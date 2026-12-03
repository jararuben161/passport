// SERVIDOR: guardia que busca al usuario del login
// QUÉ HACE: busca el correo en la lista y, si no existe, anota el fallo y rechaza

// 1. Traemos las piezas
const usuarios = require("../05-datos/01-usuarios");
const registrarFallo = require("../07-servicios/03-registrarFallo");

// 2. Guardia que busca al usuario
function buscarUsuario(req, res, next) {
  // 2.1 Buscamos al usuario por su correo
  const usuario = usuarios.find(function (u) {
    return u.correo === req.correo;
  });

  // 2.2 Si no existe, anotamos el fallo y rechazamos
  if (!usuario) {
    registrarFallo(req.correo);
    return res.status(401).send("Correo o contraseña incorrectos");
  }

  // 2.3 Dejamos al usuario encontrado en el pedido y seguimos
  req.usuarioEncontrado = usuario;
  next();
}

// 3. Ponemos el guardia en una caja con etiqueta
module.exports = buscarUsuario;
