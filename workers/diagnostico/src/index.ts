import { asunto, correoHtml, correoTexto } from "./correo";
import { evaluar } from "./evaluate";
import type { AiRunner } from "./evaluate";
import { valorUf } from "./indicadores";
import { guardarLead, marcarCorreo } from "./leads";
import { aResultado, publico } from "./resultado";
import type { ResultadoPublico } from "./resultado";
import { parseSolicitud, tokenDe } from "./solicitud";
import { verificarTurnstile } from "./turnstile";
import type { Contacto } from "./types";

export interface Env {
  AI: Ai;
  DB: D1Database;
  INDICADORES: KVNamespace;
  EMAIL: SendEmail;
  LIMITE_IP: RateLimit;
  LIMITE_CORREO: RateLimit;
  MODEL: string;
  /** Comma-separated hosts Turnstile may report, such as the production domain. */
  TURNSTILE_HOSTNAMES: string;
  TURNSTILE_SECRET: string;
  MAIL_FROM: string;
  /** Where the result's button points. The booking tool is not chosen yet (PRD 14). */
  CTA_URL: string;
  /** Optional AI Gateway id. Unset runs the model directly. */
  GATEWAY_ID?: string;
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

function aiRunner(env: Env): AiRunner {
  const gateway = env.GATEWAY_ID;
  if (!gateway) return env.AI;
  return {
    run: (model, input) =>
      env.AI.run(model as never, input as never, { gateway: { id: gateway } }),
  };
}

async function enviarCorreo(
  env: Env,
  contacto: Contacto,
  resultado: ResultadoPublico,
  leadId: number,
) {
  try {
    await env.EMAIL.send({
      to: contacto.email,
      from: { email: env.MAIL_FROM, name: "The Goblin Forge" },
      subject: asunto(resultado),
      text: correoTexto(resultado, contacto.nombre),
      html: correoHtml(resultado, contacto.nombre),
    });
    await marcarCorreo(env.DB, leadId, "enviado");
  } catch (e) {
    console.error("correo", leadId, e);
    await marcarCorreo(env.DB, leadId, "fallido").catch(() => {});
  }
}

// Order matters (PRD 8.1): rate limit, Turnstile, then validation, and only then
// the model. A rejected request must not spend Neurons or create a lead.
export async function atender(
  request: Request,
  env: Env,
  ctx: Pick<ExecutionContext, "waitUntil">,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/diagnostico")
    return json({ error: "no existe" }, 404);
  if (request.method !== "POST") return json({ error: "usa POST" }, 405);

  const ip = request.headers.get("cf-connecting-ip") ?? "desconocida";
  if (!(await env.LIMITE_IP.limit({ key: ip })).success)
    return json({ error: "demasiados intentos, espera un minuto" }, 429);

  const body = await request.json().catch(() => null);
  const token = tokenDe(body);
  if (!token) return json({ error: "verificación fallida" }, 403);
  const turnstile = await verificarTurnstile(
    token,
    ip,
    env.TURNSTILE_SECRET,
    env.TURNSTILE_HOSTNAMES,
    fetcher,
  );
  if (!turnstile.ok) {
    console.warn("turnstile rechazado", { ip, motivo: turnstile.motivo });
    return json({ error: "verificación fallida" }, 403);
  }

  const parsed = parseSolicitud(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const { contacto, form } = parsed.solicitud;
  if (!(await env.LIMITE_CORREO.limit({ key: contacto.email })).success)
    return json({ error: "demasiados intentos, espera un minuto" }, 429);

  let uf: number;
  try {
    uf = await valorUf(env.INDICADORES, fetcher);
  } catch (e) {
    console.error("uf", e);
    return json({ error: "indicadores no disponibles" }, 503);
  }

  const ev = await evaluar(aiRunner(env), env.MODEL, form, uf);
  const resultado = aResultado(ev, uf, env.CTA_URL);
  try {
    const leadId = await guardarLead(env.DB, {
      contacto,
      form,
      resultado,
      ev,
      modelo: env.MODEL,
    });
    ctx.waitUntil(enviarCorreo(env, contacto, publico(resultado), leadId));
  } catch (e) {
    // The person still gets the result on screen even if the lead is lost.
    console.error("lead", e);
  }
  return json(publico(resultado));
}

export default {
  fetch: (request, env, ctx) => atender(request, env, ctx),
} satisfies ExportedHandler<Env>;
