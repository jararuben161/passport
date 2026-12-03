// SERVIDOR: perdona los intentos fallidos
// QUÉ HACE: borra la ficha de un correo cuando el login sale bien

// 1. Traemos las fichas
const fichas = require("../05-datos/03-fichas");

// 2. Función que borra la ficha de un correo
function limpiarFallos(correo) {
  delete fichas[correo];
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = limpiarFallos;
