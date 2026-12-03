// SERVIDOR: guardia de la contraseña del login
// QUÉ HACE: compara la contraseña con el hash y, si no coincide, anota el fallo y rechaza

// 1. Traemos las piezas
const bcrypt = require("bcryptjs");
const registrarFallo = require("../07-servicios/03-registrarFallo");

// 2. Guardia que compara la contraseña
function comprobarContrasena(req, res, next) {
  // 2.1 Comparamos la contraseña con el hash guardado
  const hashGuardado = req.usuarioEncontrado.contrasenaHash;
  const coincide = bcrypt.compareSync(req.contrasena, hashGuardado); /// como no se puede deshajear lo que hace es comprar la salt y el costo que se usaron para crearlo y con eso hashea la contraseña, compra el resutlado ydevuelve

  // 2.2 Si no coincide, anotamos el fallo y rechazamos
  if (!coincide) {
    registrarFallo(req.correo);
    return res.status(401).send("Correo o contraseña incorrectos");
  }

  // 2.3 Si coincide, seguimos
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = comprobarContrasena;
