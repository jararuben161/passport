// SERVIDOR: ruta de registro
// QUÉ HACE: crea un usuario nuevo después de pasar todos los guardias de validación

// 1. Traemos las herramientas
const express = require("express");
const bcrypt = require("bcryptjs");

// 2. Traemos los datos
const usuarios = require("../05-datos/01-usuarios");
const nuevoId = require("../05-datos/02-ids");

// 3. Traemos los guardias que revisan el registro
const validarTextos = require("../03-middlewares/04-validarTextos");
const exigirArroba = require("../03-middlewares/05-exigirArroba");
const exigirContrasenaLarga = require("../03-middlewares/06-exigirContrasenaLarga");
const correoNoExiste = require("../03-middlewares/07-correoNoExiste");

// 4. Creamos un grupo de rutas
const router = express.Router();

// 5. Función final: guarda al usuario (solo se ejecuta si pasó todos los guardias)
function guardarUsuario(req, res) {
  // 5.1 Guardamos la contraseña en la caja fuerte (hash)
  const hash = bcrypt.hashSync(req.contrasena, 10);

  // 5.2 Guardamos al usuario. El rol SIEMPRE es "usuario"
  usuarios.push({
    id: nuevoId(),
    correo: req.correo,
    contrasenaHash: hash,
    rol: "usuario",
  });

  // 5.3 Avisamos que salió bien
  res.send("Usuario registrado");
}

// 6. La ruta: primero los guardias, en orden, y al final la función
router.post(
  "/registro",
  validarTextos,
  exigirArroba,
  exigirContrasenaLarga,
  correoNoExiste,
  guardarUsuario
);

// 7. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
