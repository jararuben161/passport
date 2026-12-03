// SERVIDOR: el contador de números de socio
// QUÉ HACE: entrega un id distinto cada vez que se lo piden

// 1. El primer id libre es el 2, porque el 1 es del administrador
let siguienteId = 2;

// 2. Función que entrega un id y deja listo el siguiente
function nuevoId() {
  const id = siguienteId;
  siguienteId = siguienteId + 1;
  return id;
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = nuevoId;
