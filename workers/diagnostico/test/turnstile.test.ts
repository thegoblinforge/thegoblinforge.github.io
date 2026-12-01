import { describe, expect, test } from "bun:test";
import { verificarTurnstile } from "../src/turnstile";

const responde = (body: unknown, status = 200) =>
  (async () => Response.json(body, { status })) as unknown as typeof fetch;

const ok = {
  success: true,
  action: "diagnostico",
  hostname: "thegoblinforge.dev",
};
const verificar = (
  f: typeof fetch,
  secret = "s",
  hosts = "thegoblinforge.dev",
) => verificarTurnstile("tok", "1.1.1.1", secret, hosts, f);

describe("verificarTurnstile", () => {
  test("acepta acción y hostname esperados", async () => {
    expect(await verificar(responde(ok))).toEqual({ ok: true });
  });
  test("rechaza otra acción", async () => {
    expect((await verificar(responde({ ...ok, action: "login" }))).ok).toBe(
      false,
    );
  });
  test("rechaza un hostname que no está en la lista", async () => {
    expect(
      (await verificar(responde({ ...ok, hostname: "otro.dev" }))).ok,
    ).toBe(false);
  });
  test("rechaza success false y devuelve el código", async () => {
    const r = await verificar(
      responde({ success: false, "error-codes": ["timeout-or-duplicate"] }),
    );
    expect(r).toEqual({ ok: false, motivo: "timeout-or-duplicate" });
  });
  test("rechaza si siteverify responde 500", async () => {
    expect((await verificar(responde({}, 500))).ok).toBe(false);
  });
  test("rechaza sin secreto o sin hostnames configurados", async () => {
    expect((await verificar(responde(ok), "")).ok).toBe(false);
    expect((await verificar(responde(ok), "s", " , ")).ok).toBe(false);
  });
  test("acepta la respuesta sin acción solo con claves de prueba", async () => {
    const prueba = { success: true, hostname: "example.com" };
    expect((await verificar(responde(prueba), "s", "example.com")).ok).toBe(
      false,
    );
    const conMeta = { ...prueba, metadata: { result_with_testing_key: true } };
    expect((await verificar(responde(conMeta), "s", "example.com")).ok).toBe(
      true,
    );
  });
  test("envía secreto, token e IP por formulario", async () => {
    let enviado = "";
    const f = (async (_u: unknown, init?: RequestInit) => {
      enviado = String(init?.body);
      return Response.json(ok);
    }) as unknown as typeof fetch;
    await verificar(f, "mi-secreto");
    const p = new URLSearchParams(enviado);
    expect(p.get("secret")).toBe("mi-secreto");
    expect(p.get("response")).toBe("tok");
    expect(p.get("remoteip")).toBe("1.1.1.1");
  });
});
