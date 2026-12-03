// SERVIDOR: fábrica de carnets (JWT)
// QUÉ HACE: arma el carnet de un usuario, con el correo cifrado, y lo firma

// 1. Traemos las herramientas
const jwt = require("jsonwebtoken");
const cifrar = require("../06-utilidades/02-cifrar");

// 2. Palabra secreta con la que se firma el carnet
const secretoJwt = process.env.JWT_SECRET;

// 3. Función que crea el carnet de un usuario
function crearToken(usuario) {
  // 3.1 Lo que va adentro del carnet. El correo va cifrado
  const contenido = {
    id: usuario.id,
    rol: usuario.rol,
    datos: cifrar(usuario.correo),
  };

  // 3.2 El carnet vence en 1 hora
  const opciones = { expiresIn: "1h" };

  // 3.3 Firmamos el carnet y lo devolvemos
  return jwt.sign(contenido, secretoJwt, opciones);
}

// 4. Ponemos la función en una caja con etiqueta
module.exports = crearToken;
