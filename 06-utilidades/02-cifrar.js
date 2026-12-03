// SERVIDOR: cifrado de textos
// QUÉ HACE: esconde un texto con la llave y devuelve "iv:textoCifrado"

// 1. Traemos las herramientas
const crypto = require("crypto");
const claveCifrado = require("./03-claveCifrado");

// 2. Función que cifra un texto (lo mete en una caja cerrada con llave)
function cifrar(texto) {
  // 2.1 Un número al azar para que el mismo texto no dé siempre el mismo resultado
  const iv = crypto.randomBytes(16); // es el vector de incializacion

  // 2.2 Preparamos la máquina de cifrar
  const cifrador = crypto.createCipheriv("aes-256-cbc", claveCifrado, iv); // 

  // 2.3 Ciframos el texto
  let cifrado = cifrador.update(texto, "utf8", "hex");
  cifrado = cifrado + cifrador.final("hex");

  // 2.4 Devolvemos el número al azar y el texto cifrado, separados por ":"
  return iv.toString("hex") + ":" + cifrado;
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = cifrar;
