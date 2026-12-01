import { describe, expect, test } from "bun:test";
import { calcular, notaImpacto, pyRound } from "../src/calc";
import type { FormInput, Juicio } from "../src/types";
import parity from "./parity.json";

function form(tareas: FormInput["tareas"]): FormInput {
  return {
    rubro: "x",
    tamano: "1-5",
    herramientas: [],
    urgencia: "sin_fecha",
    tareas,
  };
}
function juicio(j: Juicio["tareas"]): Juicio {
  return {
    tareas: j,
    tarea_prioritaria: "",
    solucion: "",
    pasos_gratis: ["a", "b", "c"],
  };
}

describe("pyRound", () => {
  test("ties go to even like Python", () => {
    expect(pyRound(0.5)).toBe(0);
    expect(pyRound(1.5)).toBe(2);
    expect(pyRound(2.5)).toBe(2);
    expect(pyRound(3.5)).toBe(4);
  });
});

describe("notaImpacto", () => {
  test("clamps at 1 and 5, scales between", () => {
    expect(notaImpacto(4.99)).toBe(1);
    expect(notaImpacto(15)).toBe(5);
    expect(notaImpacto(10)).toBe(3);
  });
});

describe("port parity with calc_diagnostico.py", () => {
  for (const [i, c] of parity.entries()) {
    test(`case ${i}`, () => {
      const out = calcular(
        form(c.tareas as FormInput["tareas"]),
        juicio(c.juicio as Juicio["tareas"]),
        c.uf,
      );
      for (const [k, t] of out.tareas.entries()) {
        const d = c.dolores[k]!;
        expect(t.horas_mes).toBe(d.horas_mes);
        expect(t.costo_horas_clp).toBe(d.costo_horas_clp);
        expect(t.costo_errores_clp).toBe(d.costo_errores_clp);
        expect(t.costo_hoy_clp).toBe(d.costo_hoy_clp);
        expect(t.c_clp).toBe(d.C_clp);
        expect(t.c_uf).toBe(d.C_uf);
      }
      expect(out.orden).toEqual(c.matriz.map((m) => m.nombre));
      for (const m of c.matriz) {
        const t = out.tareas.find((x) => x.nombre === m.nombre)!;
        expect(t.notas).toEqual(m.notas as typeof t.notas);
        expect(t.total).toBe(m.total);
      }
    });
  }
});

describe("ranges", () => {
  test("low is half of high, high equals C", () => {
    const out = calcular(
      form([
        {
          proceso: "Pedidos",
          veces_semana: 120,
          min_vez: 6,
          sueldo: "600k_1m",
        },
      ]),
      juicio([
        {
          nombre: "Pedidos",
          notas: { urgencia: 4, factibilidad: 4, rapidez: 3 },
          reduccion_horas: 1,
          reduccion_errores: 0.5,
          justificacion: "x",
        },
      ]),
      41446.78,
    );
    const t = out.tareas[0]!;
    expect(t.ahorro_alto_clp).toBe(t.c_clp);
    expect(t.ahorro_bajo_clp).toBe(Math.round(t.c_clp / 2));
  });
});
