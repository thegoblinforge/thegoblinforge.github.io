-- One row per accepted evaluation. `email` is the key to erase a person on request.
CREATE TABLE leads (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  email           TEXT    NOT NULL,
  nombre          TEXT,
  empresa         TEXT,
  consentimiento  INTEGER NOT NULL CHECK (consentimiento = 1),
  respuestas      TEXT    NOT NULL,
  resultado       TEXT    NOT NULL,
  personalizado   INTEGER NOT NULL,
  uf              REAL    NOT NULL,
  modelo          TEXT    NOT NULL,
  tokens_in       INTEGER NOT NULL,
  tokens_out      INTEGER NOT NULL,
  correo_estado   TEXT    NOT NULL DEFAULT 'pendiente'
);

CREATE INDEX leads_email ON leads (email);
CREATE INDEX leads_created_at ON leads (created_at);
