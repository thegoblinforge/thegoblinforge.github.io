import { describe, expect, test } from "bun:test";
import { evaluar } from "../src/evaluate";
import type { AiRunner } from "../src/evaluate";
import type { FormInput } from "../src/types";

const form: FormInput = {
  rubro: "Distribuidora",
  tamano: "6-15",
  herramientas: ["WhatsApp"],
  urgencia: "este_mes",
  tareas: [
    {
      proceso: "Pedidos por WhatsApp",
      veces_semana: 120,
      min_vez: 6,
      sueldo: "600k_1m",
    },
  ],
};

const good = {
  tareas: [
    {
      nombre: "Pedidos por WhatsApp",
      notas: { urgencia: 4, factibilidad: 4, rapidez: 3 },
      reduccion_horas: 0.8,
      reduccion_errores: 0.5,
      justificacion: "Se repite todos los días.",
    },
  ],
  tarea_prioritaria: "Pedidos por WhatsApp",
  solucion: "Un asistente ordena los pedidos.",
  pasos_gratis: ["a", "b", "c"],
};
const reply = (args: unknown) => ({
  choices: [
    {
      message: {
        tool_calls: [
          {
            function: {
              name: "evaluar_diagnostico",
              arguments: JSON.stringify(args),
            },
          },
        ],
      },
    },
  ],
  usage: { prompt_tokens: 900, completion_tokens: 300 },
});

function fake(
  ...replies: unknown[]
): AiRunner & { calls: Record<string, unknown>[] } {
  const calls: Record<string, unknown>[] = [];
  return {
    calls,
    async run(_m, input) {
      calls.push(input);
      const r = replies.shift();
      if (r instanceof Error) throw r;
      return r;
    },
  };
}

describe("evaluar", () => {
  test("forces the tool and personalizes on a valid reply", async () => {
    const ai = fake(reply(good));
    const ev = await evaluar(ai, "m", form, 41000);
    expect(ai.calls[0]!.tool_choice).toEqual({
      type: "function",
      function: { name: "evaluar_diagnostico" },
    });
    expect(ev.personalizado).toBe(true);
    expect(ev.intentos).toBe(1);
    expect(ev.tokens).toEqual({ in: 900, out: 300 });
    expect(ev.prioridad_discrepa).toBe(false);
  });

  test("retries once after an invalid reply", async () => {
    const ai = fake(reply({ ...good, pasos_gratis: ["a"] }), reply(good));
    const ev = await evaluar(ai, "m", form, 41000);
    expect(ev.intentos).toBe(2);
    expect(ev.personalizado).toBe(true);
  });

  test("falls back to defaults without a custom solution after two failures", async () => {
    const ai = fake(new Error("boom"), { response: "texto libre" });
    const ev = await evaluar(ai, "m", form, 41000);
    expect(ev.personalizado).toBe(false);
    expect(ev.solucion).toBeNull();
    expect(ev.intentos).toBe(2);
    expect(ev.calculo.tareas[0]!.ahorro_alto_clp).toBeGreaterThan(0);
  });

  test("flags a model priority that disagrees with the score order", async () => {
    const ai = fake(reply({ ...good, tarea_prioritaria: "Otra cosa" }));
    expect((await evaluar(ai, "m", form, 41000)).prioridad_discrepa).toBe(true);
  });
});
