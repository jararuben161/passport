// SERVIDOR: guardia del bloqueo por intentos fallidos
// QUÉ HACE: frena el login si el correo está bloqueado

// 1. Traemos las fichas
const fichas = require("../05-datos/03-fichas");

// 2. Guardia que revisa si el correo está bloqueado
function limiteRevisar(req, res, next) {
  // 2.1 Si el pedido no trae datos, seguimos (otro guardia lo va a rechazar)
  if (!req.body) {
    return next();
  }

  // 2.2 Buscamos la ficha de ese correo
  const correo = req.body.correo;
  const ficha = fichas[correo];

  // 2.3 Si no hay ficha, nunca falló: lo dejamos pasar
  if (!ficha) {
    return next();
  }

  // 2.4 Si el bloqueo todavía no terminó, rechazamos
  if (ficha.bloqueadoHasta > Date.now()) {
    return res.status(429).send("Demasiados intentos. Probá de nuevo más tarde");
  }

  // 2.5 Si el bloqueo ya terminó, dejamos pasar
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = limiteRevisar;
