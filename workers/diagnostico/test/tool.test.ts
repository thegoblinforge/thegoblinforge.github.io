import { describe, expect, test } from "bun:test";
import { extractToolArguments, parseJuicio } from "../src/tool";

const ok = {
  tareas: [
    {
      nombre: "Pedidos",
      notas: { urgencia: 4, factibilidad: 4, rapidez: 3 },
      reduccion_horas: 0.8,
      reduccion_errores: 0.5,
      justificacion: "Se repite todos los días.",
    },
  ],
  tarea_prioritaria: "Pedidos",
  solucion: "Un asistente toma los pedidos por WhatsApp.",
  pasos_gratis: ["a", "b", "c"],
};

describe("parseJuicio", () => {
  test("accepts a valid judgment", () => {
    expect(parseJuicio(ok, 1).ok).toBe(true);
  });
  test.each([
    [
      "nota fuera de rango",
      {
        ...ok,
        tareas: [
          {
            ...ok.tareas[0],
            notas: { urgencia: 6, factibilidad: 4, rapidez: 3 },
          },
        ],
      },
    ],
    [
      "nota no entera",
      {
        ...ok,
        tareas: [
          {
            ...ok.tareas[0],
            notas: { urgencia: 3.5, factibilidad: 4, rapidez: 3 },
          },
        ],
      },
    ],
    [
      "reduccion > 1",
      { ...ok, tareas: [{ ...ok.tareas[0], reduccion_horas: 1.2 }] },
    ],
    ["faltan tareas", { ...ok, tareas: [] }],
    ["2 pasos", { ...ok, pasos_gratis: ["a", "b"] }],
    ["sin solucion", { ...ok, solucion: "" }],
  ])("rejects %s", (_name, bad) => {
    expect(parseJuicio(bad, 1).ok).toBe(false);
  });
});

describe("extractToolArguments", () => {
  test("OpenAI shape with string arguments", () => {
    const res = {
      choices: [
        {
          message: {
            tool_calls: [
              { function: { name: "x", arguments: JSON.stringify(ok) } },
            ],
          },
        },
      ],
    };
    expect(extractToolArguments(res)).toEqual(ok);
  });
  test("legacy shape with object arguments", () => {
    expect(
      extractToolArguments({ tool_calls: [{ name: "x", arguments: ok }] }),
    ).toEqual(ok);
  });
  test("no tool call yields undefined", () => {
    expect(extractToolArguments({ response: "hola" })).toBeUndefined();
    expect(
      extractToolArguments({ choices: [{ message: { content: "hola" } }] }),
    ).toBeUndefined();
  });
});
