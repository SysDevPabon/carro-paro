CREATE TABLE permisos_modulos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modulo VARCHAR(50) NOT NULL,
  rol VARCHAR(50) NOT NULL,
  permitido BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(modulo, rol)
);

-- Estado actual reconstruido (respeta todo lo ya construido) + corrige enfermería/reposiciones
INSERT INTO permisos_modulos (modulo, rol, permitido) VALUES
  ('dashboard', 'enfermeria', true), ('dashboard', 'regente', true), ('dashboard', 'supervisor', true), ('dashboard', 'biomedico', false),
  ('equipos', 'enfermeria', true), ('equipos', 'regente', false), ('equipos', 'supervisor', true), ('equipos', 'biomedico', true),
  ('equipos_biomedicos', 'enfermeria', true), ('equipos_biomedicos', 'regente', true), ('equipos_biomedicos', 'supervisor', true), ('equipos_biomedicos', 'biomedico', true),
  ('inventario', 'enfermeria', true), ('inventario', 'regente', true), ('inventario', 'supervisor', true), ('inventario', 'biomedico', false),
  ('movimientos', 'enfermeria', true), ('movimientos', 'regente', false), ('movimientos', 'supervisor', true), ('movimientos', 'biomedico', false),
  ('reposiciones', 'enfermeria', true), ('reposiciones', 'regente', true), ('reposiciones', 'supervisor', true), ('reposiciones', 'biomedico', false),
  ('verificaciones', 'enfermeria', true), ('verificaciones', 'regente', false), ('verificaciones', 'supervisor', true), ('verificaciones', 'biomedico', false),
  ('reportes', 'enfermeria', true), ('reportes', 'regente', true), ('reportes', 'supervisor', true), ('reportes', 'biomedico', false),
  ('carga_masiva', 'enfermeria', true), ('carga_masiva', 'regente', true), ('carga_masiva', 'supervisor', false), ('carga_masiva', 'biomedico', false);

SELECT modulo, rol, permitido FROM permisos_modulos ORDER BY modulo, rol;