// SERVIDOR: ruta de logout
// QUÉ HACE: borra la sesión del servidor y la cookie del navegador

// 1. Traemos Express
const express = require("express");

// 2. Creamos un grupo de rutas
const router = express.Router();

// 3. Función que cierra la sesión
function cerrarSesion(req, res) {
  // 3.1 Borramos la sesión del cuaderno del servidor
  req.session.destroy(function () {
    // 3.2 Borramos la cookie del navegador
    res.clearCookie("connect.sid");
    res.send("Sesión cerrada");
  });
}

// 4. Conectamos la dirección con la función
router.post("/logout", cerrarSesion);

// 5. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
