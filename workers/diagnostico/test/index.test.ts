import { describe, expect, test } from "bun:test";
import { atender } from "../src/index";
import { cuerpoBueno, fakeEnv, fakeFetch, peticion } from "./fakes";

const ctx = () => {
  const pendientes: Promise<unknown>[] = [];
  return {
    waitUntil: (p: Promise<unknown>) => void pendientes.push(p),
    listo: () => Promise.all(pendientes),
  };
};

const filas = (s: ReturnType<typeof fakeEnv>["sqlite"]) =>
  s.query("SELECT COUNT(*) AS n FROM leads").get() as { n: number };

describe("acceptance: a rejected request costs nothing (PRD 8.1)", () => {
  const rechazos: [string, unknown][] = [
    ["sin token", { ...cuerpoBueno(), turnstile_token: undefined }],
    ["token falso", cuerpoBueno("falso")],
    ["cuerpo vacío", null],
  ];
  for (const [nombre, cuerpo] of rechazos) {
    test(nombre, async () => {
      const { env, sqlite, espias } = fakeEnv();
      const c = ctx();
      const res = await atender(peticion(cuerpo), env, c, fakeFetch(espias));
      await c.listo();
      expect(res.status).toBe(403);
      expect(espias.ai).toBe(0);
      expect(espias.correos).toHaveLength(0);
      expect(filas(sqlite).n).toBe(0);
    });
  }

  test("token reutilizado", async () => {
    const { env, sqlite, espias } = fakeEnv();
    const f = fakeFetch(espias);
    const c = ctx();
    const primero = await atender(peticion(cuerpoBueno()), env, c, f);
    const segundo = await atender(peticion(cuerpoBueno()), env, c, f);
    await c.listo();
    expect(primero.status).toBe(200);
    expect(segundo.status).toBe(403);
    expect(espias.ai).toBe(1);
    expect(filas(sqlite).n).toBe(1);
  });

  test("hostname distinto al permitido", async () => {
    const { env, espias, sqlite } = fakeEnv();
    const res = await atender(
      peticion(cuerpoBueno()),
      env,
      ctx(),
      fakeFetch(espias, "otro.example"),
    );
    expect(res.status).toBe(403);
    expect(espias.ai).toBe(0);
    expect(filas(sqlite).n).toBe(0);
  });

  test("siteverify caído no deja pasar", async () => {
    const { env, espias } = fakeEnv();
    const caido = (async () => {
      throw new Error("red");
    }) as unknown as typeof fetch;
    const res = await atender(peticion(cuerpoBueno()), env, ctx(), caido);
    expect(res.status).toBe(403);
    expect(espias.ai).toBe(0);
  });

  test("límite por IP responde 429 antes de verificar", async () => {
    const { env, espias } = fakeEnv({
      LIMITE_IP: {
        limit: async () => ({ success: false }),
      } as unknown as RateLimit,
    });
    const res = await atender(
      peticion(cuerpoBueno()),
      env,
      ctx(),
      fakeFetch(espias),
    );
    expect(res.status).toBe(429);
    expect(espias.siteverify).toHaveLength(0);
    expect(espias.ai).toBe(0);
  });

  test("límite por correo responde 429 sin llamar al modelo", async () => {
    const { env, espias, sqlite } = fakeEnv({
      LIMITE_CORREO: {
        limit: async () => ({ success: false }),
      } as unknown as RateLimit,
    });
    const res = await atender(
      peticion(cuerpoBueno()),
      env,
      ctx(),
      fakeFetch(espias),
    );
    expect(res.status).toBe(429);
    expect(espias.ai).toBe(0);
    expect(filas(sqlite).n).toBe(0);
  });
});

describe("validation after Turnstile", () => {
  test("sin consentimiento no evalúa", async () => {
    const { env, espias } = fakeEnv();
    const res = await atender(
      peticion({ ...cuerpoBueno(), consentimiento: false }),
      env,
      ctx(),
      fakeFetch(espias),
    );
    expect(res.status).toBe(400);
    expect(espias.ai).toBe(0);
  });

  test("correo inválido", async () => {
    const { env, espias } = fakeEnv();
    const res = await atender(
      peticion({ ...cuerpoBueno(), contacto: { email: "no-es-correo" } }),
      env,
      ctx(),
      fakeFetch(espias),
    );
    expect(res.status).toBe(400);
  });
});

describe("accepted request", () => {
  test("devuelve el resultado, guarda el lead y envía el correo", async () => {
    const { env, sqlite, espias, kv } = fakeEnv();
    const c = ctx();
    const res = await atender(
      peticion(cuerpoBueno()),
      env,
      c,
      fakeFetch(espias),
    );
    await c.listo();
    expect(res.status).toBe(200);
    const r = (await res.json()) as Record<string, any>;
    expect(r.prioritaria.nombre).toBe("Pedidos por WhatsApp");
    expect(r.totales.ahorro_alto_clp).toBeGreaterThan(
      r.totales.ahorro_bajo_clp,
    );
    expect(r.cta_url).toBe("https://agenda.example/diagnostico");
    expect(r.juicio).toBeUndefined();
    expect(kv.get("uf")).toBe("41000");

    const fila = sqlite.query("SELECT * FROM leads").get() as Record<
      string,
      any
    >;
    expect(fila.email).toBe("ana@ejemplo.cl");
    expect(fila.correo_estado).toBe("enviado");
    expect(fila.tokens_in).toBe(900);
    // The free steps are for the booked call: stored, never sent out.
    expect(JSON.parse(fila.resultado)).toEqual({
      ...r,
      pasos_gratis: ["a", "b", "c"],
    });
    expect(r.pasos_gratis).toBeUndefined();

    expect(espias.correos).toHaveLength(1);
    expect(espias.correos[0]).toMatchObject({ to: "ana@ejemplo.cl" });
    expect(String(espias.correos[0]!.text)).toContain("Pedidos por WhatsApp");
    for (const parte of ["text", "html"])
      expect(String(espias.correos[0]![parte])).not.toMatch(/gratis/i);
  });

  test("si el correo falla, el resultado sigue y el lead queda marcado", async () => {
    const { env, sqlite, espias } = fakeEnv({
      EMAIL: {
        send: async () => {
          throw new Error("sin dominio");
        },
      } as unknown as SendEmail,
    });
    const c = ctx();
    const res = await atender(
      peticion(cuerpoBueno()),
      env,
      c,
      fakeFetch(espias),
    );
    await c.listo();
    expect(res.status).toBe(200);
    expect(
      (sqlite.query("SELECT correo_estado FROM leads").get() as any)
        .correo_estado,
    ).toBe("fallido");
  });

  test("segunda evaluación usa la UF en KV", async () => {
    const { env, espias } = fakeEnv();
    const f = fakeFetch(espias);
    const c = ctx();
    await atender(peticion(cuerpoBueno("bueno-1")), env, c, f);
    await atender(peticion(cuerpoBueno("bueno-2")), env, c, f);
    await c.listo();
    expect(espias.ai).toBe(2);
  });
});
