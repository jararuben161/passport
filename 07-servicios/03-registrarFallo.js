// SERVIDOR: anota un intento fallido
// QUÉ HACE: suma un fallo al correo y lo bloquea cuando llega al máximo

// 1. Traemos las piezas
const fichas = require("../05-datos/03-fichas");
const registroFallos = require("../05-datos/04-registroFallos");
const limites = require("../02-config/02-limites");

// 2. Función que anota un fallo
function registrarFallo(correo) {
  // 2.1 Si el correo no tiene ficha, la creamos
  if (!fichas[correo]) {
    fichas[correo] = { cantidad: 0, bloqueadoHasta: 0 };
  }

  const ficha = fichas[correo];

  // 2.2 Si tuvo un bloqueo y ya terminó, empezamos a contar de cero
  const hayBloqueoViejo = ficha.bloqueadoHasta > 0;
  const bloqueoTerminado = ficha.bloqueadoHasta <= Date.now();

  if (hayBloqueoViejo && bloqueoTerminado) {
    ficha.cantidad = 0;
    ficha.bloqueadoHasta = 0;
  }

  // 2.3 Sumamos un fallo
  ficha.cantidad = ficha.cantidad + 1;

  // 2.4 Lo anotamos en el registro del administrador
  registroFallos.push({
    correo: correo,
    fecha: new Date().toISOString(),
  });

  // 2.5 Si llegó al máximo, lo bloqueamos
  if (ficha.cantidad >= limites.maximoIntentos) {
    const milisegundos = limites.minutosBloqueo * 60 * 1000;
    ficha.bloqueadoHasta = Date.now() + milisegundos;
  }
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = registrarFallo;
