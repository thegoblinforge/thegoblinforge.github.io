export const SUELDO_RANGOS = {
  hasta_600k: 500_000,
  "600k_1m": 800_000,
  "1m_1.5m": 1_250_000,
  "1.5m_2.5m": 2_000_000,
  "mas_2.5m": 3_000_000,
} as const;
export type SueldoRango = keyof typeof SUELDO_RANGOS;

export const HORAS_LABORALES_MES = 180;
export const MAX_TAREAS = 3;

export type Urgencia = "este_mes" | "1_3_meses" | "sin_fecha";

export interface TareaInput {
  proceso: string;
  veces_semana: number;
  min_vez: number;
  errores_semana?: number;
  costo_error?: number;
  sueldo: SueldoRango;
}

export interface FormInput {
  rubro: string;
  tamano: "1-5" | "6-15" | "16-30" | "30+";
  herramientas: string[];
  urgencia: Urgencia;
  tareas: TareaInput[];
}

export interface Notas {
  urgencia: number;
  factibilidad: number;
  rapidez: number;
}

export interface TareaJuicio {
  nombre: string;
  notas: Notas;
  reduccion_horas: number;
  reduccion_errores: number;
  justificacion: string;
}

export interface Juicio {
  tareas: TareaJuicio[];
  tarea_prioritaria: string;
  solucion: string;
  pasos_gratis: [string, string, string];
}

export interface Contacto {
  email: string;
  nombre?: string;
  empresa?: string;
}

/** Everything the browser sends to POST /api/diagnostico. */
export interface Solicitud {
  token: string;
  contacto: Contacto;
  form: FormInput;
}
