import type { Evaluacion } from "./evaluate";
import type { Resultado } from "./resultado";
import type { Contacto, FormInput } from "./types";

export type CorreoEstado = "pendiente" | "enviado" | "fallido";

export async function guardarLead(
  db: Pick<D1Database, "prepare">,
  datos: {
    contacto: Contacto;
    form: FormInput;
    resultado: Resultado;
    ev: Evaluacion;
    modelo: string;
  },
): Promise<number> {
  const { contacto, form, resultado, ev, modelo } = datos;
  const fila = await db
    .prepare(
      `INSERT INTO leads (email, nombre, empresa, consentimiento, respuestas, resultado,
         personalizado, uf, modelo, tokens_in, tokens_out)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
    .bind(
      contacto.email,
      contacto.nombre ?? null,
      contacto.empresa ?? null,
      JSON.stringify(form),
      JSON.stringify(resultado),
      ev.personalizado ? 1 : 0,
      resultado.uf,
      modelo,
      ev.tokens.in,
      ev.tokens.out,
    )
    .first<{ id: number }>();
  if (!fila) throw new Error("no se pudo guardar el lead");
  return fila.id;
}

export async function marcarCorreo(
  db: Pick<D1Database, "prepare">,
  id: number,
  estado: CorreoEstado,
): Promise<void> {
  await db
    .prepare("UPDATE leads SET correo_estado = ? WHERE id = ?")
    .bind(estado, id)
    .run();
}
