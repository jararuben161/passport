// SERVIDOR: arma la fila de guardias y conecta las piezas
// QUÉ HACE: enciende el servidor y pone en fila los guardias (JSON, cookies, sesión, CSRF) antes de las rutas

// 1. Cargamos los datos secretos del .env (tiene que ir ANTES de traer nuestras piezas)
require("./02-config/01-entorno");

// 2. Traemos las herramientas
const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

// 3. Traemos los guardias
const sesiones = require("./03-middlewares/01-sesiones");
const csrfCrear = require("./03-middlewares/02-csrfCrear");
const csrfRevisar = require("./03-middlewares/03-csrfRevisar");

// 4. Traemos los grupos de rutas
const rutasPaginas = require("./04-rutas/01-paginas");
const rutaTokenCsrf = require("./04-rutas/02-tokenCsrf");
const rutaRegistro = require("./04-rutas/03-registro");
const rutaLogin = require("./04-rutas/04-login");
const rutaLogout = require("./04-rutas/05-logout");
const rutaPerfilCookie = require("./04-rutas/06-perfilCookie");
const rutaPerfilJwt = require("./04-rutas/07-perfilJwt");
const rutasAdmin = require("./04-rutas/08-admin/01-index");

// 5. Creamos la aplicación
const app = express();

// 6. El puerto: la puerta por donde entra la gente
const puerto = 3000;

// 7. Leer datos en formato JSON
app.use(express.json());

// 8. Leer datos que vienen de formularios HTML
app.use(express.urlencoded({ extended: false }));

// 9. Leer las cookies que llegan
app.use(cookieParser());

// 10. Servir los archivos de la carpeta publico (el CSS)
app.use(express.static(path.join(__dirname, "09-publico")));

// 11. Activar las sesiones con cookie
app.use(sesiones);

// 12. Crear el token CSRF de cada visitante
app.use(csrfCrear);

// 13. Revisar el token CSRF en los pedidos que cambian datos
app.use(csrfRevisar);

// 14. Conectar las rutas
app.use(rutasPaginas);
app.use(rutaTokenCsrf);
app.use(rutaRegistro);
app.use(rutaLogin);
app.use(rutaLogout);
app.use(rutaPerfilCookie);
app.use(rutaPerfilJwt);

// 15. Rutas solo para administradores (todas empiezan con /admin)
app.use("/admin", rutasAdmin);

// 16. Si la ruta no existe, avisamos
app.use(function (req, res) {
  res.status(404).send("Ruta no encontrada");
});

// 17. Encendemos el servidor
app.listen(puerto, function () {
  console.log("Servidor andando en http://localhost:" + puerto);
});
