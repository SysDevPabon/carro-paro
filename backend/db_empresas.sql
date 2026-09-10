-- Nueva tabla de empresas
CREATE TABLE empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(200) NOT NULL UNIQUE,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- El servicio (no la sede) es el que pertenece a una empresa
ALTER TABLE servicios ADD COLUMN empresa_id UUID REFERENCES empresas(id);

-- Los usuarios de enfermería quedan ligados a una empresa fija
ALTER TABLE usuarios ADD COLUMN empresa_id UUID REFERENCES empresas(id);

-- Datos reales
INSERT INTO empresas (nombre) VALUES
  ('Centro de Cuidados Cardioneurovasculares Pabón'),
  ('Clínica Cardioneurovascular Pabón');

-- Verificación
SELECT * FROM empresas;
\d servicios
\d usuarios