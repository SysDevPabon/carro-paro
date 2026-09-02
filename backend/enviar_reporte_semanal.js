require('dotenv').config();
const { generarYEnviar } = require('./src/controllers/reporteSemanalController');

const hasta = new Date();
const desde = new Date();
desde.setDate(desde.getDate() - 7);

generarYEnviar(desde, hasta)
  .then((resultado) => {
    console.log(`${new Date().toISOString()}: Reporte semanal enviado - ${resultado.movimientos} movimientos, ${resultado.novedades} novedades`);
    process.exit(0);
  })
  .catch((error) => {
    console.error(`${new Date().toISOString()}: ERROR al enviar reporte semanal - ${error.message}`);
    process.exit(1);
  });