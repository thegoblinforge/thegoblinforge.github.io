import type { ResultadoPublico } from "./resultado";

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});
const uf = new Intl.NumberFormat("es-CL", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const horas = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });

export const fmtClp = (n: number) => clp.format(n);
export const fmtUf = (n: number) => `${uf.format(n)} UF`;
export const fmtHoras = (n: number) => `${horas.format(n)} h`;

export const rango = (bajo: number, alto: number, f: (n: number) => string) =>
  `${f(bajo)} a ${f(alto)}`;

const CTA_BOTON = "Agendar Diagnóstico Express";
const CTA_NOTA =
  "Son 30 minutos y cuesta 2 UF. Se abona al proyecto si seguimos.";
const LOGO_URL = "https://thegoblinforge.dev/goblin-mark.png";
const PIE =
  "Es una estimación automática con tus respuestas; el diagnóstico la afina.";

export const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function asunto(r: ResultadoPublico) {
  return `Podrías ahorrar ${rango(r.totales.ahorro_bajo_clp, r.totales.ahorro_alto_clp, fmtClp)} al mes`;
}

export function correoTexto(r: ResultadoPublico, nombre?: string): string {
  const t = r.totales;
  const lineas = [
    nombre ? `Hola ${nombre},` : "Hola,",
    "",
    "Este es el resultado de tu autodiagnóstico de ahorro.",
    "",
    "DÓNDE TE DUELE MÁS",
    r.prioritaria.nombre +
      (r.prioritaria.motivo ? `. ${r.prioritaria.motivo}` : ""),
    "",
    "CUÁNTO TE CUESTA HOY Y CUÁNTO PODRÍAS AHORRAR (al mes)",
    `Tiempo en tareas repetitivas: ${fmtHoras(t.horas_mes)}`,
    `Costo hoy: ${fmtClp(t.costo_hoy_clp)}`,
    `Ahorro potencial: ${rango(t.ahorro_bajo_clp, t.ahorro_alto_clp, fmtClp)} (${rango(t.ahorro_bajo_uf, t.ahorro_alto_uf, fmtUf)})`,
  ];
  if (r.solucion) lineas.push("", "QUÉ HARÍAMOS", r.solucion);
  lineas.push("", `${CTA_BOTON}: ${r.cta_url}`, CTA_NOTA, "", PIE);
  return lineas.join("\n");
}

export function correoHtml(r: ResultadoPublico, nombre?: string): string {
  const t = r.totales;
  const h = (s: string) =>
    `<h2 style="font-size:16px;margin:24px 0 6px">${esc(s)}</h2>`;
  const p = (s: string) =>
    `<p style="margin:0 0 8px;line-height:1.5">${esc(s)}</p>`;
  const partes = [
    `<p style="margin:0 0 20px"><img src="${LOGO_URL}" width="40" height="40" alt="" style="vertical-align:middle;border-radius:6px"> <span style="font-size:18px;font-weight:bold;vertical-align:middle;margin-left:8px">The Goblin Forge</span></p>`,
    p(nombre ? `Hola ${nombre},` : "Hola,"),
    p("Este es el resultado de tu autodiagnóstico de ahorro."),
    h("Dónde te duele más"),
    p(
      r.prioritaria.nombre +
        (r.prioritaria.motivo ? `. ${r.prioritaria.motivo}` : ""),
    ),
    h("Cuánto te cuesta hoy y cuánto podrías ahorrar (al mes)"),
    p(`Tiempo en tareas repetitivas: ${fmtHoras(t.horas_mes)}`),
    p(`Costo hoy: ${fmtClp(t.costo_hoy_clp)}`),
    p(
      `Ahorro potencial: ${rango(t.ahorro_bajo_clp, t.ahorro_alto_clp, fmtClp)} (${rango(t.ahorro_bajo_uf, t.ahorro_alto_uf, fmtUf)})`,
    ),
  ];
  if (r.solucion) partes.push(h("Qué haríamos"), p(r.solucion));
  partes.push(
    `<p style="margin:28px 0 4px"><a href="${esc(r.cta_url)}" style="display:inline-block;background:#e8742c;color:#1a0f08;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold;font-size:15px">${CTA_BOTON}</a></p>`,
    `<p style="margin:0 0 20px;font-size:13px;color:#555">${esc(CTA_NOTA)}</p>`,
    `<p style="color:#666;font-size:13px">${esc(PIE)}</p>`,
  );
  return `<!doctype html><html lang="es"><body style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:16px;color:#222">${partes.join("")}</body></html>`;
}
