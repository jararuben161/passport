// SERVIDOR: reglas de la sesión y la cookie
// QUÉ HACE: define la sesión con cookie y guarda las sesiones en archivos del disco

// 1. Traemos las herramientas
const session = require("express-session"); ///paquete de extension de express que noa yuda a crear sesiones y la sesiones son datos de memoria que guardan...
const path = require("path");
const crearAlmacen = require("session-file-store"); ///complemento que guarda en archivos en el disco aunque apagues todo 

// 2. Preparamos el almacén: guarda cada sesión como un archivo en el disco
const AlmacenEnArchivos = crearAlmacen(session);

// 3. Configuramos el almacén
const almacen = new AlmacenEnArchivos({
  // 3.1 Carpeta donde se guardan las sesiones
  path: path.join(__dirname, "..", "sesiones-guardadas"), ///ver middlewares y crea una nueva carpeta 

  // 3.2 Cuánto vive una sesión guardada: 1 día (en segundos)
  ttl: 24 * 60 * 60,

  // 3.3 No reintentar si no encuentra un archivo
  retries: 0,
});

// 4. Por defecto, la cookie Secure está apagada (para poder practicar en localhost)
let cookieSegura = false;

// 5. Si el programa corre en producción (internet real), la prendemos
if (process.env.NODE_ENV === "production") {
  cookieSegura = true;
}

// 6. Configuramos la sesión
const sesiones = session({
  // 6.1 Dónde se guardan las sesiones (en el disco, no en la memoria)
  store: almacen, ///es onde se guardan as sesiones 

  // 6.2 Palabra secreta con la que se firma la cookie
  secret: process.env.SESSION_SECRET,//

  // 6.3 No guardar sesiones que no tienen nada adentro
  saveUninitialized: false,

  // 6.4 No volver a guardar una sesión que no cambió
  resave: false,

  // 6.5 Reglas de la cookie
  cookie: {
    // 6.5.1 El JavaScript del navegador NO puede leer esta cookie
    httpOnly: true,

    // 6.5.2 Solo viaja por conexiones HTTPS (si cookieSegura es true)
    secure: cookieSegura,

    // 6.5.3 No se envía desde otros sitios (ayuda contra CSRF)
    sameSite: "strict",

    // 6.5.4 Dura 1 día aunque se cierre el navegador (en milisegundos)
    maxAge: 24 * 60 * 60 * 1000,
  },
});

// 7. Ponemos la sesión en una caja con etiqueta
module.exports = sesiones;
