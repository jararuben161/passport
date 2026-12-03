// SERVIDOR: guardia de correos repetidos
// QUÉ HACE: rechaza el registro si el correo ya está en la lista de usuarios

// 1. Traemos la lista de usuarios
const usuarios = require("../05-datos/01-usuarios");

// 2. Guardia que busca el correo en la lista
function correoNoExiste(req, res, next) {
  // 2.1 Buscamos si algún usuario ya tiene ese correo
  const yaExiste = usuarios.find(function (u) {
    return u.correo === req.correo;
  });

  // 2.2 Si ya existe, rechazamos
  if (yaExiste) {
    return res.status(400).send("Ese correo ya está registrado");
  }

  // 2.3 Si no existe, seguimos
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = correoNoExiste;
