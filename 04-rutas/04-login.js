// SERVIDOR: ruta de login
// QUÉ HACE: después de pasar los guardias, entrega un JWT o inicia la sesión con cookie

// 1. Traemos Express
const express = require("express");

// 2. Traemos los servicios
const crearToken = require("../07-servicios/01-crearToken");
const limpiarFallos = require("../07-servicios/02-limpiarFallos");

// 3. Traemos los guardias que revisan el login
const limiteRevisar = require("../03-middlewares/08-limiteRevisar");
const validarTextos = require("../03-middlewares/04-validarTextos");
const buscarUsuario = require("../03-middlewares/09-buscarUsuario");
const comprobarContrasena = require("../03-middlewares/10-comprobarContrasena");

// 4. Creamos un grupo de rutas
const router = express.Router();

// 5. Función final: solo se ejecuta si la contraseña era correcta
function entregarSesion(req, res) {
  // 5.1 El usuario lo dejó el guardia buscarUsuario
  const usuario = req.usuarioEncontrado;
  const tipo = req.body.tipo;

  // 5.2 Como acertó, borramos sus fallos
  limpiarFallos(req.correo);

  // 5.3 Opción JWT: le entregamos el carnet
  if (tipo === "jwt") {
    const token = crearToken(usuario);
    return res.json({ token: token });
  }

  // 5.4 Opción cookie: anotamos al usuario en la sesión
  req.session.usuario = {
    id: usuario.id,
    correo: usuario.correo,
    rol: usuario.rol,
  };

  res.send("Login correcto con cookie");
}

// 6. La ruta: primero los guardias, en orden, y al final la función
router.post(
  "/login",
  limiteRevisar,
  validarTextos,
  buscarUsuario,
  comprobarContrasena,
  entregarSesion
);

// 7. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
