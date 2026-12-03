// SERVIDOR: ruta de administrador para ver intentos fallidos
// QUÉ HACE: devuelve el registro de todos los fallos de login

// 1. Traemos el registro de fallos
const registroFallos = require("../../05-datos/04-registroFallos");

// 2. Función que devuelve el registro
function intentosFallidos(req, res) {
  res.json(registroFallos);
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = intentosFallidos;
