const express = require('express');
const cors = require('cors');
require('dotenv').config();
require('./config/db');

const authRoutes = require('./routes/authRoutes');
const serviciosRoutes = require('./routes/serviciosRoutes');
const equiposRoutes = require('./routes/equiposRoutes');
const itemsRoutes = require('./routes/itemsRoutes');
const lotesRoutes = require('./routes/lotesRoutes');
const configRoutes = require('./routes/configRoutes');
const reportesRoutes = require('./routes/reportesRoutes');
const cargaMasivaRoutes = require('./routes/cargaMasivaRoutes');
const sedesRoutes = require('./routes/sedesRoutes');
const ubicacionesRoutes = require('./routes/ubicacionesRoutes');
const equiposBiomedicosRoutes = require('./routes/equiposBiomedicosRoutes');
const empresasRoutes = require('./routes/empresasRoutes');
const mantenimientosRoutes = require('./routes/mantenimientosRoutes');
const reporteSemanalRoutes = require('./routes/reporteSemanalRoutes');
const movimientosRoutes = require('./routes/movimientosRoutes');
const reposicionesRoutes = require('./routes/reposicionesRoutes');
const verificacionesRoutes = require('./routes/verificacionesRoutes');
const usuariosRoutes = require('./routes/usuariosRoutes');
const auditoriaRoutes = require('./routes/auditoriaRoutes');
const permisosRoutes = require('./routes/permisosRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: 'http://192.168.200.31',
  credentials: true
}));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ mensaje: '🚑 API Carro de Paro funcionando' });
});

app.use('/api/auth', authRoutes);
app.use('/api/servicios', serviciosRoutes);
app.use('/api/equipos', equiposRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/lotes', lotesRoutes);
app.use('/api/config', configRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/carga-masiva', cargaMasivaRoutes);
app.use('/api/sedes', sedesRoutes);
app.use('/api/ubicaciones', ubicacionesRoutes);
app.use('/api/equipos-biomedicos', equiposBiomedicosRoutes);
app.use('/api/empresas', empresasRoutes);
app.use('/api/mantenimientos', mantenimientosRoutes);
app.use('/api/reporte-semanal', reporteSemanalRoutes);
app.use('/api/movimientos', movimientosRoutes);
app.use('/api/reposiciones', reposicionesRoutes);
app.use('/api/verificaciones', verificacionesRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/auditoria', auditoriaRoutes);
app.use('/api/permisos', permisosRoutes);

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});