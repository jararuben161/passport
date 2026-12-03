// SERVIDOR: guardia de la puerta principal
// QUÉ HACE: deja pasar solo a quien haya iniciado sesión (cookie o JWT)

// 1. Traemos la función que averigua quién es
const obtenerUsuario = require("../06-utilidades/04-obtenerUsuario");

// 2. Guardia que revisa si hay alguien logueado
function estarLogueado(req, res, next) {
  // 2.1 Averiguamos quién es
  const usuario = obtenerUsuario(req);

  // 2.2 Si no es nadie, rechazamos
  if (!usuario) {
    return res.status(401).send("Tenés que iniciar sesión");
  }

  // 2.3 Guardamos al usuario en el pedido y seguimos
  req.usuario = usuario;
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = estarLogueado;
