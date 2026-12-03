// SERVIDOR: revisa el sello anti-falsificación (CSRF) cross site request forgery 
// QUÉ HACE: rechaza con 403 los pedidos que cambian datos y no traen el token correcto

// 1. Guardia que revisa el token
function csrfRevisar(req, res, next) {
  // 1.1 Los pedidos que solo miran (GET) no cambian nada, los dejamos pasar
  if (req.method === "GET") {
    return next();
  }

  // 1.2 Si el pedido trae un JWT en el encabezado, no necesita token CSRF
  if (req.headers["authorization"]) {
    return next();
  }

  // 1.3 Buscamos el token que mandó el cliente (en el encabezado o en el formulario)
  let tokenRecibido = req.headers["x-csrf-token"];

  if (!tokenRecibido && req.body) {
    tokenRecibido = req.body._csrf;
  }

  // 1.4 Si no hay token, o no es igual al guardado, rechazamos
  if (!tokenRecibido || tokenRecibido !== req.session.tokenCsrf) {
    return res.status(403).send("Token CSRF inválido");
  }

  // 1.5 Si coincide, dejamos pasar
  next();
}

// 2. Ponemos el guardia en una caja con etiqueta
module.exports = csrfRevisar;



////El flujo completo

//GET → pasa directo, porque no cambia nada.
//Trae Authorization (JWT) → pasa.
//Si no, busca el token en el header x-csrf-token o, si no está, en el formulario (_csrf).
//Si falta o no coincide con el de la sesión → 403.
//Si coincide → next().