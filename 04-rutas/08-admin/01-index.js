// SERVIDOR: grupo de rutas de administrador
// QUÉ HACE: pone dos guardias en todas las rutas de admin y las conecta con su función

// 1. Traemos Express
const express = require("express");

// 2. Traemos los guardias
const identificarJwt = require("../../03-middlewares/13-identificarJwt");
const soloAdministrador = require("../../03-middlewares/14-soloAdministrador");

// 3. Traemos las funciones de cada ruta
const listarUsuarios = require("./02-listarUsuarios");
const intentosFallidos = require("./03-intentosFallidos");
const eliminarUsuario = require("./04-eliminarUsuario");

// 4. Creamos un grupo de rutas
const router = express.Router();

// 5. Todas las rutas de este grupo pasan por los dos guardias
router.use(identificarJwt);
router.use(soloAdministrador);

// 6. Conectamos cada dirección con su función
router.get("/usuarios", listarUsuarios);
router.get("/intentos-fallidos", intentosFallidos);
router.delete("/usuarios/:id", eliminarUsuario);

// 7. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
