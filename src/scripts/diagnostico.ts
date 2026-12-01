import type { Resultado } from "../../workers/diagnostico/src/resultado";

const MAX_TAREAS = 3;
const ACCION = "diagnostico";

interface Turnstile {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  getResponse(id: string): string | undefined;
  reset(id: string): void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
    onTurnstileListo?: () => void;
  }
}

const must = <T extends Element>(
  sel: string,
  root: ParentNode = document,
): T => {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`falta ${sel}`);
  return el;
};

const form = must<HTMLFormElement>("#form");
const tareas = must<HTMLElement>("#tareas");
const agregar = must<HTMLButtonElement>("#agregar");
const enviar = must<HTMLButtonElement>("#enviar");
const errorEl = must<HTMLElement>("#error");
const resultadoEl = must<HTMLElement>("#resultado");
const plantilla = must<HTMLTemplateElement>("#tarea-tpl");

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});
const decimales = (n: number) =>
  new Intl.NumberFormat("es-CL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
const horas = (n: number) =>
  `${new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 }).format(n)} h`;
const rangoClp = (a: number, b: number) =>
  `${clp.format(a)} a ${clp.format(b)}`;
const rangoUf = (a: number, b: number) =>
  `${decimales(a)} a ${decimales(b)} UF`;

// Tasks ---------------------------------------------------------------

function renumerar() {
  const bloques = [...tareas.children];
  bloques.forEach((b, i) => {
    must("[data-titulo]", b).textContent = `Tarea ${i + 1}`;
    must<HTMLButtonElement>("[data-quitar]", b).hidden = bloques.length === 1;
  });
  agregar.hidden = bloques.length >= MAX_TAREAS;
}

function agregarTarea() {
  const nodo = plantilla.content.cloneNode(true) as DocumentFragment;
  const bloque = must<HTMLElement>("section", nodo);
  must("[data-quitar]", bloque).addEventListener("click", () => {
    bloque.remove();
    renumerar();
  });
  tareas.append(bloque);
  renumerar();
}
agregar.addEventListener("click", agregarTarea);
agregarTarea();

// Turnstile -----------------------------------------------------------

let widgetId: string | undefined;
function montarWidget() {
  if (widgetId || !window.turnstile) return;
  widgetId = window.turnstile.render(must("#turnstile"), {
    sitekey: form.dataset.sitekey,
    action: ACCION,
  });
}
window.onTurnstileListo = montarWidget;
const script = document.createElement("script");
script.src =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileListo";
script.async = true;
document.head.append(script);

// Payload -------------------------------------------------------------

const num = (el: HTMLInputElement) =>
  el.value.trim() === "" ? undefined : Number(el.value);
const campo = (bloque: Element, nombre: string) =>
  must<HTMLInputElement>(`[data-campo="${nombre}"]`, bloque);
const valor = (nombre: string) =>
  must<HTMLInputElement | HTMLSelectElement>(`[name="${nombre}"]`, form).value;

function payload(token: string) {
  const sueldo = valor("sueldo");
  const nombre = valor("nombre").trim();
  const empresa = valor("empresa").trim();
  return {
    turnstile_token: token,
    consentimiento: true,
    contacto: {
      email: valor("email").trim(),
      ...(nombre && { nombre }),
      ...(empresa && { empresa }),
    },
    form: {
      rubro: valor("rubro").trim(),
      tamano: valor("tamano"),
      herramientas: [
        ...form.querySelectorAll<HTMLInputElement>(
          'input[name="herramientas"]:checked',
        ),
      ].map((i) => i.value),
      urgencia: must<HTMLInputElement>('input[name="urgencia"]:checked', form)
        .value,
      tareas: [...tareas.children].map((b) => ({
        proceso: campo(b, "proceso").value.trim(),
        veces_semana: num(campo(b, "veces_semana")),
        min_vez: num(campo(b, "min_vez")),
        errores_semana: num(campo(b, "errores_semana")),
        costo_error: num(campo(b, "costo_error")),
        sueldo,
      })),
    },
  };
}

// Result --------------------------------------------------------------
// Model text goes through textContent only, never innerHTML.

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  clase: string,
  texto?: string,
) {
  const e = document.createElement(tag);
  e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function seccion(titulo: string, ...hijos: Node[]) {
  const card = el("div", "card card-border bg-base-200 border-base-300");
  const body = el("div", "card-body gap-3");
  body.append(el("h2", "card-title", titulo), ...hijos);
  card.append(body);
  return card;
}

function mostrarResultado(r: Resultado) {
  const t = r.totales;
  const partes: Node[] = [
    seccion(
      "Dónde te duele más",
      el("p", "text-lg font-semibold", r.prioritaria.nombre),
      ...(r.prioritaria.motivo
        ? [el("p", "text-base-content/75", r.prioritaria.motivo)]
        : []),
    ),
  ];

  const stats = el(
    "div",
    "stats stats-vertical sm:stats-horizontal bg-base-100 w-full",
  );
  for (const [titulo, valorTxt, desc] of [
    ["Tiempo al mes", horas(t.horas_mes), "en tareas repetitivas"],
    ["Te cuesta hoy", clp.format(t.costo_hoy_clp), "por mes"],
    [
      "Podrías ahorrar",
      rangoClp(t.ahorro_bajo_clp, t.ahorro_alto_clp),
      `${rangoUf(t.ahorro_bajo_uf, t.ahorro_alto_uf)} por mes`,
    ],
  ] as const) {
    const s = el("div", "stat");
    s.append(
      el("div", "stat-title", titulo),
      el("div", "stat-value text-2xl", valorTxt),
      el("div", "stat-desc", desc),
    );
    stats.append(s);
  }
  partes.push(seccion("Cuánto te cuesta hoy y cuánto podrías ahorrar", stats));

  if (r.solucion) {
    const hijos: Node[] = [];
    if (r.solucion_para)
      hijos.push(
        el(
          "p",
          "text-base-content/60 text-sm",
          `Sobre la tarea: ${r.solucion_para}`,
        ),
      );
    hijos.push(el("p", "", r.solucion));
    partes.push(seccion("Qué haríamos", ...hijos));
  }
  if (r.pasos_gratis) {
    const lista = el("ol", "list-decimal space-y-1 pl-5");
    for (const p of r.pasos_gratis) lista.append(el("li", "", p));
    partes.push(seccion("Si quieres partir gratis", lista));
  }

  const cta = seccion(
    "Siguiente paso",
    el(
      "p",
      "",
      "Agenda tu Diagnóstico Express de 30 minutos por 2 UF. Se abona al proyecto si seguimos.",
    ),
  );
  const boton = el(
    "a",
    "btn btn-primary btn-lg",
    "Agendar Diagnóstico Express",
  );
  boton.href = r.cta_url;
  boton.rel = "noopener";
  cta.firstElementChild?.append(boton);
  partes.push(cta);

  partes.push(
    el(
      "p",
      "text-base-content/60 text-sm",
      "Es una estimación automática con tus respuestas; el diagnóstico la afina. Te enviamos una copia por correo.",
    ),
  );

  resultadoEl.replaceChildren(...partes);
  form.hidden = true;
  resultadoEl.hidden = false;
  resultadoEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Submit --------------------------------------------------------------

function falla(mensaje: string) {
  errorEl.textContent = mensaje;
  errorEl.hidden = false;
}

const MENSAJES: Record<number, string> = {
  403: "No pudimos verificar que eres una persona. Inténtalo de nuevo.",
  429: "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.",
  503: "Un servicio externo no responde. Inténtalo en unos minutos.",
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorEl.hidden = true;
  if (!form.reportValidity()) return;
  const token = widgetId ? window.turnstile?.getResponse(widgetId) : undefined;
  if (!token)
    return falla("Espera a que termine la verificación y vuelve a enviar.");

  enviar.disabled = true;
  enviar.classList.add("loading");
  try {
    const res = await fetch("/api/diagnostico", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload(token)),
    });
    if (res.ok) return mostrarResultado((await res.json()) as Resultado);
    falla(
      MENSAJES[res.status] ?? "Revisa tus respuestas e inténtalo de nuevo.",
    );
  } catch {
    falla("No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.");
  } finally {
    enviar.disabled = false;
    enviar.classList.remove("loading");
    if (widgetId) window.turnstile?.reset(widgetId); // each token works once
  }
});
