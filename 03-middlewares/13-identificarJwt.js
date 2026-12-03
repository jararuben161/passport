// SERVIDOR: guardia que decide si hay que revisar un JWT
// QUÉ HACE: si el pedido trae el encabezado Authorization, lo manda a revisar

// 1. Traemos el guardia que revisa JWT
const jwtVerificar = require("./12-jwtVerificar");

// 2. Guardia que mira si viene un carnet
function identificarJwt(req, res, next) {
  // 2.1 Si hay encabezado Authorization, usamos el revisor de JWT
  if (req.headers["authorization"]) {
    return jwtVerificar(req, res, next);
  }

  // 2.2 Si no hay, seguimos (puede venir con cookie)
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = identificarJwt;
