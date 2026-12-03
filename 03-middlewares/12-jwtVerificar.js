// SERVIDOR: guardia que revisa el carnet (JWT)
// QUÉ HACE: comprueba la firma y el vencimiento, y deja al usuario en req.usuario

// 1. Traemos las herramientas
const jwt = require("jsonwebtoken");
const descifrar = require("../06-utilidades/05-descifrar");

// 2. Palabra secreta con la que se firmó el carnet
const secretoJwt = process.env.JWT_SECRET;

// 3. Guardia que revisa el carnet
function jwtVerificar(req, res, next) {
  // 3.1 Buscamos el encabezado Authorization. Debe verse así: "Bearer eyJhbGci..."
  const encabezado = req.headers["authorization"];

  // 3.2 Si no hay encabezado, rechazamos
  if (!encabezado) {
    return res.status(401).send("Falta el token");
  }

  // 3.3 Separamos "Bearer" del token y nos quedamos con el token
  const token = encabezado.split(" ")[1];//separa pore spacio y toma el primero o el 1 

  // 3.4 Intentamos verificar. Si algo sale mal, saltamos al catch
  try {
    const contenido = jwt.verify(token, secretoJwt);

    // 3.5 Guardamos los datos del usuario en el pedido (descifrando el correo)
    req.usuario = {
      id: contenido.id,
      rol: contenido.rol,
      correo: descifrar(contenido.datos),
    };

    // 3.6 Seguimos con lo siguiente
    next();
  } catch (error) {
    return res.status(401).send("Token inválido o vencido");
  }
}

// 4. Ponemos el guardia en una caja con etiqueta
module.exports = jwtVerificar;
