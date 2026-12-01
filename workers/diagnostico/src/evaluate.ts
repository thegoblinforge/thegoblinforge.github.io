import { calcular } from "./calc";
import type { Calculo } from "./calc";
import {
  TOOL,
  TOOL_CHOICE,
  extractToolArguments,
  parseJuicio,
  usageOf,
} from "./tool";
import type { FormInput, Juicio } from "./types";

export interface AiRunner {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Evaluacion {
  calculo: Calculo;
  solucion: string | null;
  pasos_gratis: string[] | null;
  personalizado: boolean;
  intentos: number;
  tokens: { in: number; out: number };
  /** Model named a different priority task than the code's score order. */
  prioridad_discrepa: boolean;
  juicio: Juicio | null;
}

const SYSTEM = `Eres el analista de The Goblin Forge. Recibes las respuestas de una pyme chilena sobre tareas repetitivas.
Tu único trabajo es llamar a la herramienta ${TOOL.function.name} con tu juicio. No calcules horas, dinero ni puntajes: el código lo hace.
Reglas:
- Notas de 1 a 5. urgencia: 1 = "algún día", 5 = fecha o evento en menos de 1 mes. factibilidad: 1 = sistemas cerrados sin API, 5 = datos accesibles. rapidez: 1 = más de 8 semanas, 5 = menos de 2 semanas.
- reduccion_horas y reduccion_errores son fracciones de 0 a 1 que un agente puede evitar de verdad. Sé conservador.
- Devuelve una entrada por tarea, en el mismo orden, con el nombre normalizado y corto.
- solucion: 2 a 3 frases, español de Chile, sin jerga técnica, sobre la tarea prioritaria.
- pasos_gratis: 3 pasos concretos con herramientas gratuitas, sin desacreditarlas.
- Usa solo lo que dijo la persona. No inventes cifras.`;

export function buildMessages(form: FormInput) {
  const tareas = form.tareas
    .map(
      (t, i) =>
        `${i + 1}. ${t.proceso} (${t.veces_semana} veces por semana, ${t.min_vez} min cada vez` +
        (t.errores_semana
          ? `, ${t.errores_semana} errores por semana de $${t.costo_error ?? 0} c/u`
          : "") +
        ")",
    )
    .join("\n");
  const user = `Rubro: ${form.rubro}
Personas: ${form.tamano}
Herramientas: ${form.herramientas.join(", ") || "ninguna indicada"}
Urgencia declarada: ${form.urgencia.replaceAll("_", " ")}
Tareas:
${tareas}`;
  return [
    { role: "system", content: SYSTEM },
    { role: "user", content: user },
  ];
}

const DEFAULT_NOTAS = { urgencia: 3, factibilidad: 3, rapidez: 3 };
const DEFAULT_REDUCCION = 0.5;

function sinJuicio(form: FormInput): Juicio {
  return {
    tareas: form.tareas.map((t) => ({
      nombre: t.proceso,
      notas: { ...DEFAULT_NOTAS },
      reduccion_horas: DEFAULT_REDUCCION,
      reduccion_errores: DEFAULT_REDUCCION,
      justificacion: "",
    })),
    tarea_prioritaria: "",
    solucion: "",
    pasos_gratis: ["", "", ""],
  };
}

const MAX_INTENTOS = 2;

export async function evaluar(
  ai: AiRunner,
  model: string,
  form: FormInput,
  valorUf: number,
): Promise<Evaluacion> {
  const tokens = { in: 0, out: 0 };
  let juicio: Juicio | null = null;
  let intentos = 0;
  while (!juicio && intentos < MAX_INTENTOS) {
    intentos++;
    try {
      const res = await ai.run(model, {
        messages: buildMessages(form),
        tools: [TOOL],
        tool_choice: TOOL_CHOICE,
        temperature: 0.2,
      });
      const u = usageOf(res);
      if (u) {
        tokens.in += u.in;
        tokens.out += u.out;
      }
      const parsed = parseJuicio(extractToolArguments(res), form.tareas.length);
      if (parsed.ok) juicio = parsed.juicio;
    } catch {
      // a network or model error counts as a failed attempt
    }
  }
  const usado = juicio ?? sinJuicio(form);
  const calculo = calcular(form, usado, valorUf);
  return {
    calculo,
    solucion: juicio?.solucion ?? null,
    pasos_gratis: juicio?.pasos_gratis ?? null,
    personalizado: juicio !== null,
    intentos,
    tokens,
    prioridad_discrepa:
      juicio !== null &&
      juicio.tarea_prioritaria.trim().toLowerCase() !==
        calculo.prioritaria.trim().toLowerCase(),
    juicio,
  };
}
