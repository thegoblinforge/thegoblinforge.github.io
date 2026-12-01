// Runs the golden cases against a real Workers AI model through the REST API.
// Usage: bun run eval [model] [repeticiones]
// Reads CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN from .env (see .env.example).
import "dotenv/config";
import { evaluar } from "../src/evaluate";
import type { AiRunner } from "../src/evaluate";
import type { FormInput, Notas } from "../src/types";
import golden from "./golden.json";

const MODELOS_USD_M: Record<string, [number, number]> = {
  "@cf/zai-org/glm-4.7-flash": [0.0605, 0.4],
  "@cf/google/gemma-4-26b-a4b-it": [0.1, 0.3],
  "@cf/openai/gpt-oss-20b": [0, 0],
  "@cf/openai/gpt-oss-120b": [0, 0],
};
const UF = 41_000;

const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!account || !token) {
  console.error("Falta CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN en .env");
  process.exit(1);
}
const model = process.argv[2] ?? "@cf/google/gemma-4-26b-a4b-it";
const reps = Number(process.argv[3] ?? 1);

const rest: AiRunner = {
  async run(m, input) {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${m}`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(90_000),
      },
    );
    const body = (await res.json()) as { result?: unknown; errors?: unknown };
    if (!res.ok) throw new Error(JSON.stringify(body.errors));
    return body.result;
  },
};

const within1 = (a: Notas, b: Notas) =>
  (["urgencia", "factibilidad", "rapidez"] as const).every(
    (k) => Math.abs(a[k] - b[k]) <= 1,
  );

let runs = 0,
  validos = 0,
  prioridad = 0,
  notasOk = 0,
  notasTotal = 0,
  tin = 0,
  tout = 0,
  discrepa = 0;
for (let r = 0; r < reps; r++) {
  for (const c of golden) {
    const form = c.form as FormInput;
    const ev = await evaluar(rest, model, form, UF);
    runs++;
    tin += ev.tokens.in;
    tout += ev.tokens.out;
    if (!ev.personalizado || !ev.juicio) {
      console.log(`${c.id}: SIN JUICIO VÁLIDO (${ev.intentos} intentos)`);
      continue;
    }
    validos++;
    const esperada = form.tareas[c.esperado.prioritaria]!.proceso;
    const prioOk =
      ev.calculo.orden[0] === ev.calculo.tareas[c.esperado.prioritaria]!.nombre;
    if (prioOk) prioridad++;
    if (ev.prioridad_discrepa) discrepa++;
    ev.juicio.tareas.forEach((t, i) => {
      notasTotal++;
      if (within1(t.notas, c.esperado.notas[i] as Notas)) notasOk++;
    });
    console.log(
      `${c.id}: prioridad ${prioOk ? "OK" : "MAL"} (esperada: ${esperada.slice(0, 40)}) orden=${ev.calculo.orden.join(" > ")}`,
    );
  }
}
const [pin, pout] = MODELOS_USD_M[model] ?? [0, 0];
const usd = (tin * pin + tout * pout) / 1e6;
console.log(`\nmodelo ${model}, ${runs} corridas`);
console.log(`tool calls válidos: ${validos}/${runs}`);
console.log(`prioridad = esperada: ${prioridad}/${validos}`);
console.log(`modelo y código discrepan en prioridad: ${discrepa}/${validos}`);
console.log(`notas dentro de ±1: ${notasOk}/${notasTotal}`);
console.log(
  `tokens por corrida: ${Math.round(tin / runs)} in, ${Math.round(tout / runs)} out; USD por corrida: ${(usd / runs).toFixed(5)}`,
);
