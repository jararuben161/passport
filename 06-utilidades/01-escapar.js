// SERVIDOR: limpieza de textos
// QUÉ HACE: cambia los símbolos peligrosos por versiones inofensivas (protección XSS)

// 1. Función que limpia un texto
function escapar(texto) {
  texto = texto.trim();
  texto = texto.replace(/&/g, "&amp;");
  texto = texto.replace(/</g, "&lt;");
  texto = texto.replace(/>/g, "&gt;");
  texto = texto.replace(/"/g, "&quot;");
  texto = texto.replace(/'/g, "&#39;");
  return texto;
}

// 2. Ponemos la función en una caja con etiqueta
module.exports = escapar;
