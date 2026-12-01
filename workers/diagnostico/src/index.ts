import { evaluar } from "./evaluate";
import { parseForm } from "./form";
import { valorUf } from "./indicadores";

interface Env {
  AI: Ai;
  MODEL: string;
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

// Prototype: no Turnstile, D1, email or rate limit yet (PRD phase v1).
// Do not deploy this route publicly before Turnstile (PRD 8.1) is in front of it.
export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api/diagnostico")
      return json({ error: "no existe" }, 404);
    if (request.method !== "POST") return json({ error: "usa POST" }, 405);

    const body = await request.json().catch(() => null);
    const parsed = parseForm(body);
    if (!parsed.ok) return json({ error: parsed.error }, 400);

    let uf: number;
    try {
      uf = await valorUf();
    } catch (e) {
      console.error("uf", e);
      return json({ error: "indicadores no disponibles" }, 503);
    }
    const ev = await evaluar(env.AI, env.MODEL, parsed.form, uf);
    const { juicio: _juicio, ...publico } = ev;
    return json({ uf, ...publico });
  },
} satisfies ExportedHandler<Env>;
