import { MAX_TAREAS, SUELDO_RANGOS } from "./types";
import type { FormInput, TareaInput, Urgencia } from "./types";

type Parsed = { ok: true; form: FormInput } | { ok: false; error: string };

const TAMANOS = ["1-5", "6-15", "16-30", "30+"] as const;
const URGENCIAS: Urgencia[] = ["este_mes", "1_3_meses", "sin_fecha"];

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null;
const count = (v: unknown, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : null;

function parseTarea(raw: unknown, i: number): TareaInput | string {
  if (!isRecord(raw)) return `tareas[${i}] no es objeto`;
  const proceso = text(raw.proceso, 300);
  const veces = count(raw.veces_semana, 1000);
  const min = count(raw.min_vez, 600);
  if (!proceso) return `tareas[${i}].proceso falta`;
  if (veces === null || veces === 0)
    return `tareas[${i}].veces_semana inválido`;
  if (min === null || min === 0) return `tareas[${i}].min_vez inválido`;
  if (typeof raw.sueldo !== "string" || !(raw.sueldo in SUELDO_RANGOS))
    return `tareas[${i}].sueldo inválido`;
  const errores =
    raw.errores_semana === undefined ? 0 : count(raw.errores_semana, 1000);
  const costo = raw.costo_error === undefined ? 0 : count(raw.costo_error, 1e9);
  if (errores === null || costo === null)
    return `tareas[${i}] errores inválidos`;
  return {
    proceso,
    veces_semana: veces,
    min_vez: min,
    errores_semana: errores,
    costo_error: costo,
    sueldo: raw.sueldo as TareaInput["sueldo"],
  };
}

export function parseForm(raw: unknown): Parsed {
  if (!isRecord(raw)) return { ok: false, error: "cuerpo no es objeto" };
  const rubro = text(raw.rubro, 200);
  if (!rubro) return { ok: false, error: "rubro falta" };
  if (!TAMANOS.includes(raw.tamano as never))
    return { ok: false, error: "tamano inválido" };
  if (!URGENCIAS.includes(raw.urgencia as Urgencia))
    return { ok: false, error: "urgencia inválida" };
  const herramientas = Array.isArray(raw.herramientas) ? raw.herramientas : [];
  if (
    !herramientas.every((h) => typeof h === "string" && h.length <= 60) ||
    herramientas.length > 10
  )
    return { ok: false, error: "herramientas inválidas" };
  if (
    !Array.isArray(raw.tareas) ||
    raw.tareas.length < 1 ||
    raw.tareas.length > MAX_TAREAS
  )
    return { ok: false, error: `se aceptan de 1 a ${MAX_TAREAS} tareas` };
  const tareas: TareaInput[] = [];
  for (const [i, t] of raw.tareas.entries()) {
    const p = parseTarea(t, i);
    if (typeof p === "string") return { ok: false, error: p };
    tareas.push(p);
  }
  return {
    ok: true,
    form: {
      rubro,
      tamano: raw.tamano as FormInput["tamano"],
      herramientas: herramientas as string[],
      urgencia: raw.urgencia as Urgencia,
      tareas,
    },
  };
}
