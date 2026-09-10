// Devuelve el id de empresa por el que hay que filtrar, o null si no aplica restricción.
// Enfermería: siempre su propia empresa (viene fija en su token).
// Regente: puede elegir cuál empresa ver, mandando la cabecera X-Empresa-Id.
// Los demás roles (admin, supervisor, biomedico) ven todo, sin restricción.
const obtenerEmpresaFiltro = (req) => {
  if (req.usuario.rol === 'enfermeria') return req.usuario.empresa_id;
  if (req.usuario.rol === 'regente' && req.headers['x-empresa-id']) return req.headers['x-empresa-id'];
  return null;
};

module.exports = obtenerEmpresaFiltro;