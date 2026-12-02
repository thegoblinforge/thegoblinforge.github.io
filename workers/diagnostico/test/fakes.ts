import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Env } from "../src/index";

/** The smallest slice of D1 the Worker uses, backed by real SQLite and the real migration. */
export function fakeD1() {
  const sqlite = new Database(":memory:");
  sqlite.run(
    readFileSync(join(import.meta.dir, "../migrations/0001_leads.sql"), "utf8"),
  );
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) {
          args = a;
          return stmt;
        },
        async first() {
          return sqlite.query(sql).get(...(args as never[]));
        },
        async run() {
          sqlite.query(sql).run(...(args as never[]));
          return { success: true };
        },
      };
      return stmt;
    },
  } as unknown as D1Database;
  return { db, sqlite };
}

export const reply = (args: unknown) => ({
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

export const juicio = {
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

export const formulario = {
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

export interface Espias {
  ai: number;
  correos: Record<string, unknown>[];
  siteverify: string[];
}

/** An Env where every binding is a recording fake. */
export function fakeEnv(over: Partial<Env> = {}) {
  const { db, sqlite } = fakeD1();
  const espias: Espias = { ai: 0, correos: [], siteverify: [] };
  const kv = new Map<string, string>();
  const permitir = { success: true };
  const env: Env = {
    AI: {
      async run() {
        espias.ai++;
        return reply(juicio);
      },
    } as unknown as Ai,
    DB: db,
    INDICADORES: {
      get: async (k: string) => kv.get(k) ?? null,
      put: async (k: string, v: string) => void kv.set(k, v),
    } as unknown as KVNamespace,
    EMAIL: {
      async send(m: Record<string, unknown>) {
        espias.correos.push(m);
        return { messageId: "m1" };
      },
    } as unknown as SendEmail,
    LIMITE_IP: { limit: async () => permitir } as unknown as RateLimit,
    LIMITE_CORREO: { limit: async () => permitir } as unknown as RateLimit,
    MODEL: "modelo-falso",
    TURNSTILE_HOSTNAMES: "thegoblinforge.dev",
    TURNSTILE_SECRET: "secreto",
    MAIL_FROM: "diagnostico@mail.thegoblinforge.dev",
    CTA_URL: "https://agenda.example/diagnostico",
    ...over,
  };
  return { env, sqlite, espias, kv };
}

/** siteverify accepts every token once; findic returns a fixed UF. */
export function fakeFetch(espias: Espias, hostname = "thegoblinforge.dev") {
  const usados = new Set<string>();
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("siteverify")) {
      const body = new URLSearchParams(String(init?.body));
      const token = body.get("response") ?? "";
      espias.siteverify.push(token);
      const valido = token.startsWith("bueno") && !usados.has(token);
      usados.add(token);
      return Response.json(
        valido
          ? { success: true, action: "diagnostico", hostname }
          : { success: false, "error-codes": ["invalid-input-response"] },
      );
    }
    if (url.includes("findic"))
      return Response.json({ serie: [{ fecha: "2026-12-01", valor: 41_000 }] });
    throw new Error(`fetch inesperado: ${url}`);
  }) as typeof fetch;
}

export function peticion(body: unknown, ip = "1.2.3.4") {
  return new Request("https://thegoblinforge.dev/api/diagnostico", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify(body),
  });
}

export const cuerpoBueno = (token = "bueno-1") => ({
  turnstile_token: token,
  consentimiento: true,
  contacto: { email: "Ana@Ejemplo.cl", nombre: "Ana" },
  form: formulario,
});
