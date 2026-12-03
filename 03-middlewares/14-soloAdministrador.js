// SERVIDOR: guardia de la zona de administradores
// QUÉ HACE: deja pasar solo a quien haya iniciado sesión y tenga el rol administrador

// 1. Traemos la función que averigua quién es
const obtenerUsuario = require("../06-utilidades/04-obtenerUsuario");

// 2. Guardia que revisa el rol
function soloAdministrador(req, res, next) {
  // 2.1 Averiguamos quién es
  const usuario = obtenerUsuario(req);

  // 2.2 Si no es nadie, rechazamos
  if (!usuario) {
    return res.status(401).send("Tenés que iniciar sesión");
  }

  // 2.3 Si su rol no es administrador, rechazamos
  if (usuario.rol !== "administrador") {
    return res.status(403).send("Solo para administradores");
  }

  // 2.4 Guardamos al usuario en el pedido y seguimos
  req.usuario = usuario;
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = soloAdministrador;
