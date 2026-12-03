// SERVIDOR: la llave para cifrar
// QUÉ HACE: convierte la frase secreta del .env en una llave de 32 bytes exactos

// 1. crypto ya viene con Node (no se instala)
const crypto = require("crypto");

// 2. Armamos la llave: sha256 siempre devuelve 32 bytes
const claveCifrado = crypto
  .createHash("sha256")
  .update(process.env.CLAVE_CIFRADO)
  .digest();

// 3. Ponemos la llave en una caja con etiqueta
module.exports = claveCifrado;
