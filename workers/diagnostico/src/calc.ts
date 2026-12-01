import { HORAS_LABORALES_MES, SUELDO_RANGOS } from "./types";
import type { FormInput, Juicio, Notas } from "./types";

const SEM_MES = 4.3;
const PESOS = {
  impacto: 0.35,
  urgencia: 0.25,
  factibilidad: 0.2,
  rapidez: 0.2,
};
const REDUCCION_BAJA = 0.5;

// Python's round(): decides on the exact binary value, and exact ties go to
// the even neighbour. Math.round and x*10^n both differ (2.15 is below the tie).
export function pyRound(x: number, digits = 0): number {
  const exact = Math.abs(x).toFixed(digits + 25);
  const isTie = new RegExp(`5${"0".repeat(24)}$`).test(exact.slice(-25));
  const rounded = Number(Math.abs(x).toFixed(digits));
  if (!isTie) return Math.sign(x) * rounded;
  const k = 10 ** digits;
  const down = Math.floor(Math.abs(x) * k);
  return (Math.sign(x) * (down % 2 === 0 ? down : down + 1)) / k;
}

export function notaImpacto(ufMes: number): number {
  if (ufMes < 5) return 1;
  if (ufMes >= 15) return 5;
  return pyRound(1 + ((ufMes - 5) / 10) * 4);
}

export interface TareaCalculada {
  nombre: string;
  horas_mes: number;
  costo_horas_clp: number;
  costo_errores_clp: number;
  costo_hoy_clp: number;
  c_clp: number;
  c_uf: number;
  ahorro_bajo_clp: number;
  ahorro_alto_clp: number;
  notas: Notas & { impacto: number };
  total: number;
}

export interface Calculo {
  tareas: TareaCalculada[];
  orden: string[];
  prioritaria: string;
  total_costo_hoy_clp: number;
  total_ahorro_bajo_clp: number;
  total_ahorro_alto_clp: number;
}

export function calcular(
  form: FormInput,
  juicio: Juicio,
  valorUf: number,
): Calculo {
  const tareas = form.tareas.map((t, i): TareaCalculada => {
    const j = juicio.tareas[i];
    if (!j) throw new Error(`falta juicio para la tarea ${i}`);
    const valorHora = SUELDO_RANGOS[t.sueldo] / HORAS_LABORALES_MES;
    const horasMes = ((t.veces_semana * t.min_vez) / 60) * SEM_MES;
    const costoHoras = horasMes * valorHora;
    const costoErr = (t.errores_semana ?? 0) * SEM_MES * (t.costo_error ?? 0);
    const c = costoHoras * j.reduccion_horas + costoErr * j.reduccion_errores;
    const notas = { ...j.notas, impacto: notaImpacto(c / valorUf) };
    const total =
      notas.impacto * PESOS.impacto +
      notas.urgencia * PESOS.urgencia +
      notas.factibilidad * PESOS.factibilidad +
      notas.rapidez * PESOS.rapidez;
    return {
      nombre: j.nombre,
      horas_mes: pyRound(horasMes, 1),
      costo_horas_clp: pyRound(costoHoras),
      costo_errores_clp: pyRound(costoErr),
      costo_hoy_clp: pyRound(costoHoras + costoErr),
      c_clp: pyRound(c),
      c_uf: pyRound(c / valorUf, 2),
      ahorro_bajo_clp: pyRound(c * REDUCCION_BAJA),
      ahorro_alto_clp: pyRound(c),
      notas,
      total: pyRound(total, 2),
    };
  });
  const ordenadas = [...tareas].sort((a, b) => b.total - a.total);
  const sum = (f: (t: TareaCalculada) => number) =>
    tareas.reduce((acc, t) => acc + f(t), 0);
  return {
    tareas,
    orden: ordenadas.map((t) => t.nombre),
    prioritaria: ordenadas[0]!.nombre,
    total_costo_hoy_clp: sum((t) => t.costo_hoy_clp),
    total_ahorro_bajo_clp: sum((t) => t.ahorro_bajo_clp),
    total_ahorro_alto_clp: sum((t) => t.ahorro_alto_clp),
  };
}
