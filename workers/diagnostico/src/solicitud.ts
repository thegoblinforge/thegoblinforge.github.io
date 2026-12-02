import { parseForm } from "./form";
import type { Contacto, Solicitud } from "./types";

type Parsed = { ok: true; solicitud: Solicitud } | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function optionalText(v: unknown, max: number): string | undefined | null {
  if (v === undefined || v === "") return undefined;
  return typeof v === "string" && v.trim().length <= max ? v.trim() : null;
}

function parseContacto(raw: unknown): Contacto | string {
  if (!isRecord(raw)) return "contacto falta";
  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  if (email.length > 254 || !EMAIL.test(email)) return "correo inválido";
  const nombre = optionalText(raw.nombre, 100);
  const empresa = optionalText(raw.empresa, 100);
  if (nombre === null || empresa === null) return "nombre o empresa inválido";
  return {
    email: email.toLowerCase(),
    ...(nombre && { nombre }),
    ...(empresa && { empresa }),
  };
}

/** Read on its own because Turnstile runs before any other validation (PRD 8.1). */
export function tokenDe(raw: unknown): string | null {
  const token = isRecord(raw) ? raw.turnstile_token : undefined;
  return typeof token === "string" && token && token.length <= 2048
    ? token
    : null;
}

export function parseSolicitud(raw: unknown): Parsed {
  if (!isRecord(raw)) return { ok: false, error: "cuerpo no es objeto" };
  const token = tokenDe(raw);
  if (!token) return { ok: false, error: "token falta" };
  if (raw.consentimiento !== true)
    return { ok: false, error: "falta el consentimiento" };
  const contacto = parseContacto(raw.contacto);
  if (typeof contacto === "string") return { ok: false, error: contacto };
  const form = parseForm(raw.form);
  if (!form.ok) return { ok: false, error: form.error };
  return { ok: true, solicitud: { token, contacto, form: form.form } };
}
