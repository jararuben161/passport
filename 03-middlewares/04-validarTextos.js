// SERVIDOR: guardia que revisa los datos del formulario
// QUÉ HACE: comprueba que correo y contraseña sean textos y limpia el correo (XSS)

// 1. Traemos la función que limpia textos
const escapar = require("../06-utilidades/01-escapar");

// 2. Guardia que revisa los datos
function validarTextos(req, res, next) {
  // 2.1 Si el pedido no trae datos, rechazamos
  if (!req.body) {
    return res.status(400).send("Falta el correo o la contraseña");
  }

  // 2.2 Sacamos los datos del pedido
  const correo = req.body.correo;
  const contrasena = req.body.contrasena;

  // 2.3 Revisamos que sean textos
  if (typeof correo !== "string" || typeof contrasena !== "string") {
    return res.status(400).send("Falta el correo o la contraseña");
  }

  // 2.4 Dejamos el correo limpio y la contraseña en el pedido
  req.correo = escapar(correo);
  req.contrasena = contrasena;

  // 2.5 Seguimos con lo siguiente
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = validarTextos;
