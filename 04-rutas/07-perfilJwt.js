// SERVIDOR: ruta del perfil para quien entró con JWT
// QUÉ HACE: muestra los datos que trae el carnet

// 1. Traemos las piezas
const express = require("express");
const jwtVerificar = require("../03-middlewares/12-jwtVerificar");

// 2. Creamos un grupo de rutas
const router = express.Router();

// 3. Función que muestra el perfil
function mostrarPerfil(req, res) {
  res.json(req.usuario);
}

// 4. La ruta: primero el guardia y al final la función
router.get("/perfil-jwt", jwtVerificar, mostrarPerfil);

// 5. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
