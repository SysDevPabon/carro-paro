-- 1. El serial ya no puede quedar vacío
ALTER TABLE equipos_biomedicos ALTER COLUMN serial SET NOT NULL;

-- 2. Historial de movimientos (asignación, traslado o desasignación)
CREATE TABLE equipos_biomedicos_movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipo_biomedico_id UUID REFERENCES equipos_biomedicos(id),
  equipo_id UUID REFERENCES equipos_emergencia(id),
  usuario_id UUID REFERENCES usuarios(id),
  observaciones TEXT,
  fecha_hora TIMESTAMP DEFAULT NOW()
);

-- 3. Historial de mantenimientos
CREATE TABLE equipos_biomedicos_mantenimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipo_biomedico_id UUID REFERENCES equipos_biomedicos(id),
  fecha_mantenimiento DATE NOT NULL,
  tipo VARCHAR(50),
  descripcion TEXT,
  proxima_fecha DATE,
  usuario_id UUID REFERENCES usuarios(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Verificación
\d equipos_biomedicos_movimientos
\d equipos_biomedicos_mantenimientos