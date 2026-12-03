// SERVIDOR: ruta del token CSRF
// QUÉ HACE: entrega al navegador su token CSRF para que lo mande en los POST

// 1. Traemos Express
const express = require("express");

// 2. Creamos un grupo de rutas
const router = express.Router();

// 3. Función que entrega el token guardado en la sesión
function entregarToken(req, res) {
  res.json({ token: req.session.tokenCsrf });
}

// 4. Conectamos la dirección con la función
router.get("/token-csrf", entregarToken);

// 5. Ponemos el grupo de rutas en una caja con etiqueta
module.exports = router;
