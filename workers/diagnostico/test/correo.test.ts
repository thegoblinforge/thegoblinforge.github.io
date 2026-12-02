import { describe, expect, test } from "bun:test";
import { correoHtml, correoTexto, fmtClp } from "../src/correo";
import type { Resultado } from "../src/resultado";

const r: Resultado = {
  uf: 41_000,
  prioritaria: { nombre: "Cobranza <b>manual</b>", motivo: "Pesa más." },
  tareas: [],
  totales: {
    horas_mes: 30.5,
    costo_hoy_clp: 400_000,
    ahorro_bajo_clp: 150_000,
    ahorro_alto_clp: 300_000,
    ahorro_bajo_uf: 3.66,
    ahorro_alto_uf: 7.32,
  },
  solucion: "Un recordatorio automático.",
  solucion_para: null,
  pasos_gratis: ["uno", "dos", "tres"],
  cta_url: "https://agenda.example/?a=1&b=2",
};

describe("correo", () => {
  test("formatea pesos chilenos", () => {
    expect(fmtClp(1_234_567).replace(/\s/g, " ")).toContain("1.234.567");
  });

  test("el HTML escapa lo que escribió el modelo o la persona", () => {
    const html = correoHtml(r, "<script>alert(1)</script>");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>manual</b>");
    expect(html).toContain("&lt;b&gt;manual&lt;/b&gt;");
    expect(html).toContain("a=1&amp;b=2");
  });

  test("sin solución personalizada omite esas secciones", () => {
    const texto = correoTexto({ ...r, solucion: null, pasos_gratis: null });
    expect(texto).not.toContain("QUÉ HARÍAMOS");
    expect(texto).not.toContain("SI QUIERES PARTIR GRATIS");
    expect(texto).toContain("Diagnóstico Express");
    expect(texto).toContain("estimación automática");
  });
});
