const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const ACCION = "diagnostico";

interface Respuesta {
  success?: boolean;
  action?: string;
  hostname?: string;
  metadata?: { result_with_testing_key?: boolean };
  "error-codes"?: string[];
}

export type Verificacion = { ok: true } | { ok: false; motivo: string };

/** Fails closed: a network error, a bad status or an unexpected action or host all reject. */
export async function verificarTurnstile(
  token: string,
  ip: string,
  secret: string,
  hostnames: string,
  fetcher: typeof fetch = fetch,
): Promise<Verificacion> {
  const permitidos = new Set(
    hostnames
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
  );
  if (!secret || permitidos.size === 0)
    return { ok: false, motivo: "sin configuración" };
  let r: Respuesta;
  try {
    const res = await fetcher(SITEVERIFY, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    if (!res.ok) return { ok: false, motivo: `siteverify ${res.status}` };
    r = (await res.json()) as Respuesta;
  } catch {
    return { ok: false, motivo: "siteverify inalcanzable" };
  }
  if (r.success !== true)
    return { ok: false, motivo: (r["error-codes"] ?? []).join(",") || "falló" };
  // Cloudflare's dummy keys answer without an action and always with example.com.
  const deprueba = r.metadata?.result_with_testing_key === true;
  if (r.action !== ACCION && !(deprueba && r.action === undefined))
    return { ok: false, motivo: "acción distinta" };
  if (!r.hostname || !permitidos.has(r.hostname))
    return { ok: false, motivo: "hostname no permitido" };
  return { ok: true };
}
