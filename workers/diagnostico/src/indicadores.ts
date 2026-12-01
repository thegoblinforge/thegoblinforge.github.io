interface Serie {
  serie?: { fecha?: string; valor?: number }[];
}

const TTL_SEGUNDOS = 6 * 3600;

async function ufDeFindic(fetcher: typeof fetch): Promise<number> {
  // findic lists the most recent date first.
  const res = await fetcher("https://findic.cl/api/uf", {
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`findic respondió ${res.status}`);
  const valor = ((await res.json()) as Serie).serie?.[0]?.valor;
  if (typeof valor !== "number" || !(valor > 0))
    throw new Error("findic sin valor de UF");
  return valor;
}

/** The UF changes once a day, so one KV entry spares findic from every evaluation. */
export async function valorUf(
  kv: Pick<KVNamespace, "get" | "put">,
  fetcher: typeof fetch = fetch,
): Promise<number> {
  const guardado = Number(await kv.get("uf"));
  if (guardado > 0) return guardado;
  const valor = await ufDeFindic(fetcher);
  await kv.put("uf", String(valor), { expirationTtl: TTL_SEGUNDOS });
  return valor;
}
