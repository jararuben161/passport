// SERVIDOR: guardia del correo
// QUÉ HACE: rechaza los correos que no tienen arroba

// 1. Guardia que revisa la arroba
function exigirArroba(req, res, next) {
  if (!req.correo.includes("@")) {
    return res.status(400).send("El correo no es válido");
  }

  next();
}

// 2. Ponemos el guardia en una caja con etiqueta
module.exports = exigirArroba;
