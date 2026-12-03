// SERVIDOR: los números del bloqueo por intentos fallidos
// QUÉ HACE: guarda cuántos fallos se permiten y cuántos minutos dura el bloqueo

// 1. Cuántos intentos fallidos permitimos antes de bloquear
const maximoIntentos = 5;

// 2. Cuántos minutos dura el bloqueo
const minutosBloqueo = 15;

// 3. Ponemos los dos números en una caja con etiqueta
module.exports = {
  maximoIntentos: maximoIntentos,
  minutosBloqueo: minutosBloqueo,
};
