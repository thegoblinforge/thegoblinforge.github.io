import type { ResultadoPublico as Resultado } from "../../workers/diagnostico/src/resultado";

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
const pasosEl = must<HTMLElement>("#pasos");
const atras = must<HTMLButtonElement>("#atras");
const siguiente = must<HTMLButtonElement>("#siguiente");
const progreso = must<HTMLProgressElement>("#progreso");
const progresoTexto = must<HTMLElement>("#progreso-texto");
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

// Steps ---------------------------------------------------------------
// The DOM is the state: the form never reloads, so every answer stays put
// while the person goes back and forth.

const pasos = () => [
  ...pasosEl.querySelectorAll<HTMLElement>(":scope > [data-paso]"),
];
const tareas = () =>
  pasos().filter((p) => p.querySelector("[data-campo=proceso]"));
let actual = 0;

function mostrar(indice: number) {
  const todos = pasos();
  actual = Math.min(Math.max(indice, 0), todos.length - 1);
  todos.forEach((p, i) => (p.hidden = i !== actual));
  const ultimo = actual === todos.length - 1;
  progreso.max = todos.length;
  progreso.value = actual + 1;
  progresoTexto.textContent = `Paso ${actual + 1} de ${todos.length}`;
  atras.hidden = actual === 0;
  siguiente.textContent = ultimo ? "Calcular mi ahorro" : "Siguiente →";
  errorEl.hidden = true;
  todos[actual]
    ?.querySelector<HTMLElement>(
      "input:not([type=radio]):not([type=checkbox]), select",
    )
    ?.focus({ preventScroll: true });
}

function renumerar() {
  const ts = tareas();
  ts.forEach((t, i) => {
    must("[data-titulo-tarea]", t).textContent =
      ts.length === 1
        ? "Una tarea que se repite"
        : `Tarea ${i + 1} de ${ts.length}`;
    must<HTMLButtonElement>("[data-quitar]", t).hidden = i === 0;
    must<HTMLButtonElement>("[data-agregar]", t).hidden =
      ts.length >= MAX_TAREAS;
  });
}

function nuevaTarea(despuesDe?: HTMLElement) {
  const nodo = plantilla.content.cloneNode(true) as DocumentFragment;
  const paso = must<HTMLElement>("section", nodo);
  const ancla = despuesDe ?? pasos().at(-2);
  if (ancla) ancla.after(paso);
  else pasosEl.prepend(paso);
  must("[data-quitar]", paso).addEventListener("click", () => {
    const i = pasos().indexOf(paso);
    paso.remove();
    renumerar();
    mostrar(i - 1);
  });
  must("[data-agregar]", paso).addEventListener("click", () => {
    if (!validarPaso()) return;
    nuevaTarea(paso);
    mostrar(pasos().indexOf(paso) + 1);
  });
  renumerar();
}

function validarPaso(): boolean {
  const paso = pasos()[actual];
  if (!paso) return false;
  for (const campo of paso.querySelectorAll<
    HTMLInputElement | HTMLSelectElement
  >("input, select")) {
    if (!campo.checkValidity()) {
      campo.reportValidity();
      return false;
    }
  }
  return true;
}

atras.addEventListener("click", () => mostrar(actual - 1));

// The task steps sit between "how you work" and the contact step.
nuevaTarea(pasos()[1]);
mostrar(0);

// Turnstile -----------------------------------------------------------
// Rendered at load, so the token is ready when the person reaches the end.

let widgetId: string | undefined;
function montarWidget() {
  if (widgetId || !window.turnstile) return;
  widgetId = window.turnstile.render(must("#turnstile"), {
    sitekey: form.dataset.sitekey,
    action: ACCION,
    // Its own "auto" follows the operating system, not the site's switch.
    theme: getComputedStyle(document.documentElement).colorScheme,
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
const marcado = (nombre: string) =>
  must<HTMLInputElement>(`input[name="${nombre}"]:checked`, form).value;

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
      tamano: marcado("tamano"),
      herramientas: [
        ...form.querySelectorAll<HTMLInputElement>(
          'input[name="herramientas"]:checked',
        ),
      ].map((i) => i.value),
      urgencia: marcado("urgencia"),
      tareas: tareas().map((t) => ({
        proceso: campo(t, "proceso").value.trim(),
        veces_semana: num(campo(t, "veces_semana")),
        min_vez: num(campo(t, "min_vez")),
        errores_semana: num(campo(t, "errores_semana")),
        costo_error: num(campo(t, "costo_error")),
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
    "stats stats-vertical bg-base-100 w-full overflow-visible",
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
      el("div", "stat-value text-2xl whitespace-normal", valorTxt),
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

  const cta = seccion(
    "Siguiente paso",
    el(
      "p",
      "text-base-content/75 text-sm",
      "Son 30 minutos y cuesta 2 UF. Se abona al proyecto si seguimos.",
    ),
  );
  const boton = el(
    "a",
    "btn btn-primary self-start",
    "Agendar Diagnóstico Express",
  );
  boton.href = r.cta_url;
  boton.rel = "noopener";
  cta.firstElementChild?.insertBefore(boton, cta.firstElementChild.lastChild);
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

// While the AI works, the form gives way to a large notice.
function procesando(activo: boolean) {
  const aviso = must<HTMLElement>("#procesando");
  aviso.hidden = !activo;
  pasosEl.hidden = activo;
  must<HTMLElement>("#navegacion").hidden = activo;
  if (activo) aviso.scrollIntoView({ behavior: "smooth", block: "center" });
}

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
  if (!validarPaso()) return;
  if (actual < pasos().length - 1) return mostrar(actual + 1);

  const token = widgetId ? window.turnstile?.getResponse(widgetId) : undefined;
  if (!token)
    return falla("Espera a que termine la verificación y vuelve a enviar.");

  siguiente.disabled = true; // no double submit
  procesando(true);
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
    siguiente.disabled = false;
    procesando(false);
    if (widgetId) window.turnstile?.reset(widgetId); // each token works once
  }
});
