// SERVIDOR: rutas de las páginas HTML
// QUÉ HACE: entrega al navegador la página de inicio, la de registro y la de login

// 1. Traemos las herramientas
const express = require("express");
const path = require("path");

// 2. Creamos un grupo de rutas
const router = express.Router();

// 3. Página de inicio
router.get("/", function (req, res) {
  res.sendFile(path.join(__dirname, "..", "08-vistas", "01-inicio.html"));
});

// 4. Página de registro
router.get("/pagina-registro", function (req, res) {
  res.sendFile(path.join(__dirname, "..", "08-vistas", "02-registro.html"));
});

// 5. Página de login
router.get("/pagina-login", function (req, res) {
  res.sendFile(path.join(__dirname, "..", "08-vistas", "03-login.html"));
});

// 6. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
