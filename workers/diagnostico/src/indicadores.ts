interface Serie {
  serie?: { fecha?: string; valor?: number }[];
}

// findic lists the most recent date first. KV caching comes with v1.
export async function valorUf(fetcher: typeof fetch = fetch): Promise<number> {
  const res = await fetcher("https://findic.cl/api/uf");
  if (!res.ok) throw new Error(`findic respondió ${res.status}`);
  const valor = ((await res.json()) as Serie).serie?.[0]?.valor;
  if (typeof valor !== "number" || !(valor > 0))
    throw new Error("findic sin valor de UF");
  return valor;
}
