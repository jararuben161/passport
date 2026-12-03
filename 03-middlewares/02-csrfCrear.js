// SERVIDOR: crea el sello anti-falsificación (CSRF)
// QUÉ HACE: le da a cada visitante un token secreto y lo guarda en su sesión

// 1. crypto ya viene con Node (no se instala)
const crypto = require("crypto"); ///herramienta de node que nos va yuadar a generar datos al azar 

// 2. Guardia que crea el token si el visitante todavía no tiene uno
function csrfCrear(req, res, next) {
  // 2.1 Si no tiene token, le creamos uno con 32 bytes al azar
  if (!req.session.tokenCsrf) {
    req.session.tokenCsrf = crypto.randomBytes(32).toString("hex");//// 32 bytes para que sea dificil de calcualr y hex es para string de 1 al 16 
  }

  // 2.2 Seguimos con lo siguiente
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = csrfCrear;
