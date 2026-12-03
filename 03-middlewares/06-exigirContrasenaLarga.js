// SERVIDOR: guardia de la contraseña
// QUÉ HACE: rechaza las contraseñas de menos de 6 caracteres

// 1. Guardia que revisa el largo
function exigirContrasenaLarga(req, res, next) {
  if (req.contrasena.length < 6) {
    return res.status(400).send("La contraseña debe tener al menos 6 caracteres");
  }

  next();
}

// 2. Ponemos el guardia en una caja con etiqueta
module.exports = exigirContrasenaLarga;
