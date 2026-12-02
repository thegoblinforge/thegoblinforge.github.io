import { pyRound } from "./calc";
import type { Evaluacion } from "./evaluate";

export interface TareaResultado {
  nombre: string;
  horas_mes: number;
  costo_hoy_clp: number;
  ahorro_bajo_clp: number;
  ahorro_alto_clp: number;
}

/** What the page, the email and the D1 row all show. Contains no model internals. */
export interface Resultado {
  uf: number;
  /** Ranked by the code from the notes. */
  prioritaria: { nombre: string; motivo: string | null };
  tareas: TareaResultado[];
  totales: {
    horas_mes: number;
    costo_hoy_clp: number;
    ahorro_bajo_clp: number;
    ahorro_alto_clp: number;
    ahorro_bajo_uf: number;
    ahorro_alto_uf: number;
  };
  solucion: string | null;
  /** The task the model wrote the solution about, when it is not the ranked one. */
  solucion_para: string | null;
  pasos_gratis: string[] | null;
  cta_url: string;
}

/** What leaves the Worker. The free steps stay in D1 for the booked call. */
export type ResultadoPublico = Omit<Resultado, "pasos_gratis">;

export function publico(r: Resultado): ResultadoPublico {
  const { pasos_gratis: _reservado, ...resto } = r;
  return resto;
}

const mismoNombre = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export function aResultado(
  ev: Evaluacion,
  uf: number,
  ctaUrl: string,
): Resultado {
  const { calculo, juicio } = ev;
  const sum = (f: (t: Resultado["tareas"][number]) => number) =>
    calculo.tareas.reduce((acc, t) => acc + f(t), 0);
  const idx = calculo.tareas.findIndex((t) => t.nombre === calculo.prioritaria);
  return {
    uf,
    prioritaria: {
      nombre: calculo.prioritaria,
      motivo: juicio?.tareas[idx]?.justificacion || null,
    },
    tareas: calculo.tareas.map((t) => ({
      nombre: t.nombre,
      horas_mes: t.horas_mes,
      costo_hoy_clp: t.costo_hoy_clp,
      ahorro_bajo_clp: t.ahorro_bajo_clp,
      ahorro_alto_clp: t.ahorro_alto_clp,
    })),
    totales: {
      horas_mes: pyRound(
        sum((t) => t.horas_mes),
        1,
      ),
      costo_hoy_clp: calculo.total_costo_hoy_clp,
      ahorro_bajo_clp: calculo.total_ahorro_bajo_clp,
      ahorro_alto_clp: calculo.total_ahorro_alto_clp,
      ahorro_bajo_uf: pyRound(calculo.total_ahorro_bajo_clp / uf, 2),
      ahorro_alto_uf: pyRound(calculo.total_ahorro_alto_clp / uf, 2),
    },
    solucion: ev.solucion,
    solucion_para:
      juicio && !mismoNombre(juicio.tarea_prioritaria, calculo.prioritaria)
        ? juicio.tarea_prioritaria
        : null,
    pasos_gratis: ev.pasos_gratis,
    cta_url: ctaUrl,
  };
}
