import type { Juicio, TareaJuicio } from "./types";

export const TOOL_NAME = "evaluar_diagnostico";

const nota = { type: "integer", minimum: 1, maximum: 5 };
const fraccion = { type: "number", minimum: 0, maximum: 1 };

export const TOOL = {
  type: "function",
  function: {
    name: TOOL_NAME,
    description:
      "Registra el juicio sobre las tareas de una pyme. No calcules horas, dinero ni puntajes: solo opina.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["tareas", "tarea_prioritaria", "solucion", "pasos_gratis"],
      properties: {
        tareas: {
          type: "array",
          description:
            "Una entrada por tarea, en el mismo orden en que llegaron.",
          items: {
            type: "object",
            additionalProperties: false,
            required: [
              "nombre",
              "notas",
              "reduccion_horas",
              "reduccion_errores",
              "justificacion",
            ],
            properties: {
              nombre: {
                type: "string",
                description: "Nombre corto de la tarea",
              },
              notas: {
                type: "object",
                additionalProperties: false,
                required: ["urgencia", "factibilidad", "rapidez"],
                properties: {
                  urgencia: nota,
                  factibilidad: nota,
                  rapidez: nota,
                },
              },
              reduccion_horas: fraccion,
              reduccion_errores: fraccion,
              justificacion: { type: "string", description: "Una frase" },
            },
          },
        },
        tarea_prioritaria: { type: "string" },
        solucion: {
          type: "string",
          description: "2 a 3 frases, sin jerga técnica, en español de Chile",
        },
        pasos_gratis: {
          type: "array",
          minItems: 3,
          maxItems: 3,
          items: { type: "string" },
        },
      },
    },
  },
} as const;

export const TOOL_CHOICE = {
  type: "function",
  function: { name: TOOL_NAME },
} as const;

type Parsed = { ok: true; juicio: Juicio } | { ok: false; error: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;
const inRange = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;

function parseTarea(raw: unknown, i: number): TareaJuicio | string {
  if (!isRecord(raw)) return `tareas[${i}] no es objeto`;
  const n = raw.notas;
  if (!isRecord(n)) return `tareas[${i}].notas falta`;
  for (const k of ["urgencia", "factibilidad", "rapidez"] as const) {
    const v = n[k];
    if (!inRange(v, 1, 5) || !Number.isInteger(v))
      return `tareas[${i}].notas.${k} fuera de 1-5`;
  }
  if (!isStr(raw.nombre)) return `tareas[${i}].nombre falta`;
  if (!inRange(raw.reduccion_horas, 0, 1))
    return `tareas[${i}].reduccion_horas fuera de 0-1`;
  if (!inRange(raw.reduccion_errores, 0, 1))
    return `tareas[${i}].reduccion_errores fuera de 0-1`;
  if (!isStr(raw.justificacion)) return `tareas[${i}].justificacion falta`;
  return {
    nombre: raw.nombre,
    notas: {
      urgencia: n.urgencia as number,
      factibilidad: n.factibilidad as number,
      rapidez: n.rapidez as number,
    },
    reduccion_horas: raw.reduccion_horas,
    reduccion_errores: raw.reduccion_errores,
    justificacion: raw.justificacion,
  };
}

export function parseJuicio(raw: unknown, nTareas: number): Parsed {
  if (!isRecord(raw)) return { ok: false, error: "argumentos no son objeto" };
  if (!Array.isArray(raw.tareas) || raw.tareas.length !== nTareas)
    return { ok: false, error: `se esperaban ${nTareas} tareas` };
  const tareas: TareaJuicio[] = [];
  for (const [i, t] of raw.tareas.entries()) {
    const p = parseTarea(t, i);
    if (typeof p === "string") return { ok: false, error: p };
    tareas.push(p);
  }
  if (!isStr(raw.tarea_prioritaria))
    return { ok: false, error: "tarea_prioritaria falta" };
  if (!isStr(raw.solucion)) return { ok: false, error: "solucion falta" };
  const pasos = raw.pasos_gratis;
  if (!Array.isArray(pasos) || pasos.length !== 3 || !pasos.every(isStr))
    return { ok: false, error: "pasos_gratis debe tener 3 textos" };
  return {
    ok: true,
    juicio: {
      tareas,
      tarea_prioritaria: raw.tarea_prioritaria,
      solucion: raw.solucion,
      pasos_gratis: pasos as [string, string, string],
    },
  };
}

// Workers AI returns either OpenAI shape (choices[].message.tool_calls[].function)
// or its legacy shape (tool_calls[] with name/arguments); arguments may be a string.
export function extractToolArguments(response: unknown): unknown {
  if (!isRecord(response)) return undefined;
  const choices = response.choices;
  const first =
    Array.isArray(choices) &&
    isRecord(choices[0]) &&
    isRecord(choices[0].message)
      ? (choices[0].message.tool_calls as unknown)
      : response.tool_calls;
  if (!Array.isArray(first) || !isRecord(first[0])) return undefined;
  const call = first[0];
  const args = isRecord(call.function)
    ? call.function.arguments
    : call.arguments;
  if (typeof args !== "string") return args;
  try {
    return JSON.parse(args);
  } catch {
    return undefined;
  }
}

export function usageOf(
  response: unknown,
): { in: number; out: number } | undefined {
  if (!isRecord(response) || !isRecord(response.usage)) return undefined;
  const u = response.usage;
  const i = u.prompt_tokens;
  const o = u.completion_tokens;
  return typeof i === "number" && typeof o === "number"
    ? { in: i, out: o }
    : undefined;
}
