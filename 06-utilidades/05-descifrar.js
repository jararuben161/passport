// SERVIDOR: descifrado de textos
// QUÉ HACE: abre un texto cifrado por cifrar() y devuelve el texto original

// 1. Traemos las herramientas
const crypto = require("crypto");
const claveCifrado = require("./03-claveCifrado");

// 2. Función que descifra un texto (abre la caja con la llave)
function descifrar(textoCifrado) {
  // 2.1 Separamos el número al azar y el texto cifrado
  const partes = textoCifrado.split(":");////corta el texto cada :
  const iv = Buffer.from(partes[0], "hex"); //  convierte el texto a bytes crudos, en este caso en base hex y lo hace por aprtes 
  const cifrado = partes[1]; /// el correo cifrado 

  // 2.2 Preparamos la máquina de descifrar
  const descifrador = crypto.createDecipheriv("aes-256-cbc", claveCifrado, iv);

  // 2.3 Desciframos
  let texto = descifrador.update(cifrado, "hex", "utf8");
  texto = texto + descifrador.final("utf8");

  return texto;
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = descifrar;
