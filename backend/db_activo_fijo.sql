ALTER TABLE equipos_biomedicos ADD COLUMN numero_activo_fijo VARCHAR(100);
ALTER TABLE equipos_biomedicos ADD CONSTRAINT equipos_biomedicos_activo_fijo_unique UNIQUE (numero_activo_fijo);

\d equipos_biomedicos