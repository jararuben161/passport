# PassPort — Conceptos clave para estudiar

Esta guía explica **los conceptos más importantes del proyecto** con lenguaje sencillo.
No es un resumen línea por línea (para eso está `docs/resumen.md`): es una lista de ideas
que conviene entender y poder explicar con tus palabras.

> Idea general del proyecto: es un servidor web que permite **registrarse, iniciar sesión
> de dos maneras (cookie o JWT) y entrar a una zona de administrador**, con varias
> defensas de seguridad. Todo guardado **en memoria** (sin base de datos).

---

## 0. Mapa mental: qué pasa cuando alguien entra

```text
Navegador  →  Pedido HTTP  →  Fila de middlewares  →  Ruta  →  Respuesta
                                   │
                                   ├─ leer JSON / formularios
                                   ├─ leer cookies
                                   ├─ archivos públicos (CSS)
                                   ├─ sesión
                                   ├─ crear token CSRF
                                   ├─ revisar token CSRF
                                   └─ guardias de rol
```

Si entendés esa fila, entendés casi todo el proyecto.

---

## 1. Node.js

**En una frase:** es el programa que ejecuta JavaScript fuera del navegador; en este caso,
el que corre el servidor.

- El proyecto se arranca con `node servidor.js`.
- Node trae herramientas internas que acá se usan sin instalar nada:
  - `crypto`: números al azar, cifrado, hash.
  - `path`: armar rutas de archivos.
  - `process`: leer variables de entorno y datos del proceso.
- `process.loadEnvFile()` carga el archivo `.env` (necesita Node 20.12 o más nuevo).
- `process.env.NOMBRE` lee una variable de entorno.
- `process.exit(1)` corta el programa con error.

**Ojo:** `process.loadEnvFile()` no está dentro de `try/catch`. Si no existe `.env`, el
programa se cae con un error poco claro.

---

## 2. npm y `package.json`

**En una frase:** npm es el gestor de paquetes; `package.json` es la lista de lo que
necesita el proyecto.

- `npm install` descarga las dependencias en `node_modules/`.
- Dependencias del proyecto:

| Paquete | Para qué |
|---|---|
| `express` | Crear el servidor y las rutas. |
| `express-session` | Sesiones con cookie. |
| `cookie-parser` | Leer cookies. |
| `bcryptjs` | Hashear contraseñas. |
| `jsonwebtoken` | Crear y verificar JWT. |
| `ejs` | **Está instalado pero no se usa.** |

- Detalles flojos del `package.json`: `main` apunta a `index.js` (que no existe) y no hay
  script `start`. Hoy hay que arrancar con `node servidor.js`.

---

## 3. CommonJS: `require` y `module.exports`

**En una frase:** es la forma de partir el código en archivos y compartir cosas entre ellos.

```js
// archivo que exporta
module.exports = { usuarios, nuevoId };

// archivo que importa
const datos = require("./usuarios");
```

- `require(...)` trae otro archivo **una sola vez** y guarda el resultado en caché.
- Por eso `usuarios` es un **singleton**: todos los archivos ven el mismo arreglo.
- Si dos archivos modifican `datos.usuarios`, ambos ven el cambio.

---

## 4. HTTP: pedido y respuesta

**En una frase:** es el idioma que usa el navegador para pedirle cosas al servidor.

Un pedido tiene:

- **Método:** qué querés hacer.
  - `GET`: leer (no debería cambiar nada).
  - `POST`: crear o enviar datos.
  - `DELETE`: borrar.
- **Ruta (URL):** por ejemplo `/login`.
- **Headers:** datos extra, como `Content-Type` o `Authorization`.
- **Body:** el contenido (JSON o formulario).
- **Cookies:** datos que el navegador manda automáticamente.

Una respuesta tiene:

- **Código de estado:** 200, 400, 401, 403, 404, 429, 500...
- **Headers:** por ejemplo `Set-Cookie`.
- **Body:** texto, HTML o JSON.

**En el proyecto:** `req` es el pedido y `res` la respuesta. `res.send(...)` manda texto,
`res.json(...)` manda JSON, `res.status(401).send(...)` manda texto con código 401.

---

## 5. Express

**En una frase:** Express es la librería que ordena el servidor: recibe pedidos, los pasa
por middlewares y los entrega a la ruta correcta.

```js
const app = express();
app.use(...);       // middleware para todos los pedidos
app.get(...);       // ruta GET
app.listen(3000);   // encender el servidor
```

### 5.1 `express.json()` y `express.urlencoded()`

- `express.json()`: convierte un body JSON en `req.body`.
- `express.urlencoded()`: convierte un formulario HTML en `req.body`.
- **Sin estos middlewares, `req.body` no existe.**

### 5.2 `express.static("publico")`

**En una frase:** sirve archivos tal cual están, sin pasar por rutas.

- `publico/estilos.css` se puede pedir como `/estilos.css`.
- No hay que escribir una ruta para cada archivo.

### 5.3 Router

**En una frase:** un router es un grupo de rutas en un archivo aparte.

```js
const router = express.Router();
router.post("/login", ...);
module.exports = router;

// en servidor.js
app.use(rutasAutenticacion);
app.use("/admin", rutasAdmin);   // todas las rutas llevan /admin adelante
```

- `app.use("/admin", rutasAdmin)` hace que `/usuarios` dentro del router sea `/admin/usuarios`.

### 5.4 `sendFile`

**En una frase:** manda un archivo del disco como respuesta.

```js
res.sendFile(path.join(__dirname, "vistas", "login.html"));
```

El proyecto usa `.html` estáticos con `sendFile`; **no usa EJS** aunque esté instalado.

---

## 6. Middleware

**En una frase:** es una función que se ejecuta en el medio del pedido, como un guardia
en una fila.

```js
function guardia(req, res, next) {
  // puede leer, modificar, cortar o dejar pasar
  next(); // "seguí con el siguiente"
}
```

Un middleware puede:

- Leer o cambiar `req` y `res`.
- **Cortar** el pedido con `res.status(...).send(...)`.
- **Dejar pasar** con `next()`.

**Regla de oro:** el **orden importa**. Si `cookieParser()` va después de las rutas, las
rutas no ven las cookies. En `servidor.js` el orden es:

```text
JSON → formularios → cookies → estáticos → sesión → CSRF (crear) → CSRF (revisar) → rutas → 404
```

**En el proyecto hay middlewares propios:**

| Middleware | Qué hace |
|---|---|
| `sesiones` | Crea/lee la sesión y su cookie. |
| `csrf.crear` | Genera el token CSRF y responde `/token-csrf`. |
| `csrf.revisar` | Exige el token en métodos que no son GET. |
| `limite.revisar` | Rechaza si el correo está bloqueado. |
| `roles.estarLogueado` | Exige haber iniciado sesión. |
| `roles.soloAdministrador` | Exige rol administrador. |
| `jwt.verificar` | Valida el token `Authorization: Bearer ...`. |

---

## 7. Códigos de estado HTTP

**En una frase:** un número que dice cómo salió el pedido.

| Código | Significado | Dónde aparece |
|---|---|---|
| **200** | Todo bien. | Respuestas normales. |
| **400** | El cliente mandó algo mal. | Falta correo, contraseña corta, correo repetido. |
| **401** | No sé quién sos / no estás autenticado. | Login fallido, sin sesión, token inválido. |
| **403** | Sé quién sos, pero no tenés permiso. | Token CSRF inválido, no sos administrador. |
| **404** | No existe. | Ruta o usuario no encontrado. |
| **429** | Demasiados pedidos. | Correo bloqueado por intentos fallidos. |
| **500** | Error del servidor. | No está manejado explícitamente. |

**Clave para estudiar:** **401 = no autenticado**, **403 = autenticado pero sin permiso**.

---

## 8. Variables de entorno y secretos

**En una frase:** son datos de configuración que no deben estar escritos en el código.

- Se cargan desde `.env` con `process.loadEnvFile()`.
- El archivo `.env` **no se sube al repositorio** (está en `.gitignore`).
- `.env.example` muestra qué variables hacen falta, sin valores reales.

Variables usadas:

| Variable | Para qué |
|---|---|
| `PUERTO` | Puerto del servidor (3000 por defecto). |
| `NODE_ENV` | `production` activa la cookie `secure`. |
| `SESSION_SECRET` | Firma la cookie de sesión. |
| `JWT_SECRET` | Firma los JWT. |
| `CLAVE_CIFRADO` | Clave para cifrar el correo dentro del JWT. |
| `ADMIN_CORREO` | Correo del admin inicial. |
| `ADMIN_CONTRASENA` | Contraseña del admin inicial. |

Al arrancar, el servidor **verifica que no falte ninguna**; si falta, corta con
`process.exit(1)`.

---

## 9. Datos en memoria

**En una frase:** los usuarios no están en una base de datos, sino en un arreglo de
JavaScript que vive mientras el servidor está encendido.

```js
const usuarios = [ { id: 1, correo: "...", contrasenaHash: "...", rol: "administrador" } ];
let siguienteId = 2;
```

- `nuevoId()` devuelve el número actual y suma uno.
- El admin inicial se crea cada vez que arranca el servidor, con la contraseña ya hasheada.
- **Reiniciar el servidor borra todo:** usuarios registrados, sesiones, bloqueos y fallos.
- Solo funciona bien con **un proceso**. Con varios (PM2, cluster), cada uno tendría su
  propia lista y sus propias sesiones.

---

## 10. Hashing de contraseñas (bcrypt)

**En una frase:** no se guarda la contraseña, se guarda una "huella" imposible de revertir.

```js
const hash = bcrypt.hashSync(contrasena, 10);          // guardar
const coincide = bcrypt.compareSync(contrasena, hash); // comparar
```

Conceptos:

- **Hash:** función de un solo sentido. De la contraseña sale el hash, pero del hash no
  se vuelve a la contraseña.
- **Salt:** dato aleatorio que se agrega antes de hashear. Hace que dos contraseñas iguales
  den hashes distintos. bcrypt lo maneja solo.
- **Costo (10):** cuántas veces se repite el cálculo. Más costo = más lento = más difícil
  de atacar por fuerza bruta, pero también más lento para el servidor.
- El hash de bcrypt se ve así: `$2b$10$...`.
- **Nunca** se debe guardar la contraseña en texto plano.
- **Hash ≠ cifrado:** el hash no se puede deshacer; el cifrado sí (con la clave).

**En el proyecto:** el admin se hashea al arrancar y cada usuario al registrarse. La API de
admin **no muestra** los hashes.

---

## 11. Sesiones y cookies

**En una frase:** una sesión es la memoria del servidor sobre quién sos; la cookie es el
papelito que llevás para que el servidor te reconozca.

Analogía del proyecto: el servidor te da un **número de socio** (la cookie `connect.sid`) y
guarda tus datos en su **cuaderno** (la sesión).

- **Stateful:** el estado vive en el servidor. La cookie solo lleva el identificador.
- `express-session` crea `req.session`.
- `req.session.usuario = { id, correo, rol }` guarda al usuario logueado.
- `req.session.destroy()` borra la sesión.
- `res.clearCookie("connect.sid")` borra la cookie del navegador.

### Opciones de la cookie

| Opción | Qué significa | En el proyecto |
|---|---|---|
| `httpOnly` | JavaScript del navegador no puede leerla. | Queda en `true` por defecto (está comentado). |
| `secure` | Solo viaja por HTTPS. | `true` solo en producción. |
| `sameSite: "strict"` | No se manda desde otros sitios. | Siempre. Ayuda contra CSRF. |
| `maxAge` | Cuánto dura. | 1 día. |
| `secret` | Firma la cookie para que no se pueda falsificar. | `SESSION_SECRET`. |
| `saveUninitialized: false` | No crea sesión para visitantes que no hicieron nada. | Ahorra memoria. |
| `resave: false` | No guarda de nuevo si no cambió. | Ahorra trabajo. |

### `MemoryStore`

- `express-session` guarda las sesiones **en memoria** por defecto.
- El propio paquete avisa que **no sirve para producción**.
- Con varios procesos, cada uno tiene sus sesiones.
- Mejora: `connect-redis` o `connect-sqlite3`.

### Session fixation

- Ataque donde alguien fuerza al usuario a usar una sesión que el atacante ya conoce.
- Defensa: `req.session.regenerate()` después del login.
- **En el proyecto no está implementado.** Es un punto a mencionar en un examen.

---

## 12. JWT (JSON Web Token)

**En una frase:** es un **carnet firmado** que el cliente lleva y el servidor puede revisar
sin guardar nada.

Un JWT tiene tres partes separadas por puntos:

```text
header.payload.signature
```

- **header:** algoritmo (HS256) y tipo.
- **payload:** datos (`id`, `rol`, `datos` = correo cifrado, `iat`, `exp`).
- **signature:** firma hecha con `JWT_SECRET`.

**Importante:** el payload **no está cifrado**, está solo codificado en Base64. Cualquiera
puede leerlo. Por eso el correo se cifra aparte antes de meterlo.

### Cómo se usa en el proyecto

```js
// crear
jwt.sign({ id, rol, datos: cifrar(correo) }, JWT_SECRET, { expiresIn: "1h" });

// verificar
const contenido = jwt.verify(token, JWT_SECRET);
```

- El cliente lo manda así: `Authorization: Bearer <token>`.
- El middleware `jwt.verificar`:
  1. Busca el header.
  2. Separa `"Bearer"` del token.
  3. Verifica la firma y el vencimiento.
  4. Descifra el correo y deja `req.usuario`.

### Ventajas y desventajas

| Ventajas | Desventajas |
|---|---|
| Sin estado: el servidor no guarda sesiones. | No se puede revocar antes de que venza. |
| Sirve para APIs y clientes móviles. | Si te roban el token, sirve hasta 1 hora. |
| Verificable sin consultar una base. | El payload se puede leer (no poner secretos). |

- **No hay logout con JWT** en este proyecto: el token sigue válido hasta vencer.
- **HS256** es firma simétrica: la misma clave firma y verifica.

### Sesión vs JWT

| | Cookie de sesión | JWT |
|---|---|---|
| Dónde vive el estado | Servidor | Cliente (dentro del token) |
| Se puede revocar | Sí, borrando la sesión | No (hasta que venza) |
| El servidor guarda algo | Sí | No |
| Escala a varios procesos | Necesita store compartido | Sí, si comparten la clave |
| En este proyecto | `req.session.usuario` | `req.usuario` |

---

## 13. Cifrado, hash y firma (no son lo mismo)

| Concepto | ¿Se puede revertir? | Para qué |
|---|---|---|
| **Hash** | No | Guardar contraseñas. |
| **Cifrado** | Sí, con la clave | Ocultar datos (el correo en el JWT). |
| **Firma** | No aplica | Demostrar que un dato no fue alterado. |
| **Codificación** (Base64) | Sí, sin clave | Representar datos (el payload del JWT). |

### Cifrado AES-256-CBC en el proyecto

```js
clave = sha256(CLAVE_CIFRADO)   // 32 bytes exactos
iv = 16 bytes aleatorios         // distinto en cada cifrado
resultado = "ivHex:hexCifrado"
```

- **AES-256:** algoritmo de cifrado simétrico (misma clave para cifrar y descifrar).
- **CBC:** modo de encadenamiento de bloques.
- **IV (vector de inicialización):** número aleatorio que evita que el mismo texto dé
  siempre el mismo resultado.
- **CLAVE_CIFRADO** se pasa por SHA-256 para tener exactamente 32 bytes.
- **Debilidad:** CBC no detecta manipulaciones por sí solo. Acá lo cubre la firma del JWT.
  Lo ideal sería AES-256-GCM.

---

## 14. Autenticación vs autorización

**En una frase:**

- **Autenticación** = ¿quién sos? (login).
- **Autorización** = ¿qué podés hacer? (rol).

En el proyecto:

- Autenticarse: `POST /login`.
- Autorización: `roles.estarLogueado` y `roles.soloAdministrador`.
- `obtenerUsuario()` busca primero en `req.usuario` (JWT) y después en
  `req.session.usuario` (cookie).

### Roles

- `"usuario"`: rol normal. **El registro siempre asigna este rol.**
- `"administrador"`: puede ver usuarios, ver intentos fallidos y borrar usuarios.

**Escalada de privilegios:** sería intentar hacerse admin desde el registro. El código lo
evita porque el rol está fijo en `"usuario"`.

### Zona `/admin`

Todas las rutas pasan por:

1. `identificar`: si hay `Authorization`, valida el JWT.
2. `soloAdministrador`: exige usuario y rol administrador.

Así el admin puede entrar **con cookie o con JWT**.

---

## 15. CSRF (Cross-Site Request Forgery)

**En una frase:** es un ataque donde otra página hace que tu navegador mande un pedido
peligroso a un sitio donde ya estás logueado, aprovechando tus cookies.

Ejemplo: estás logueado en el banco y entrás a una página maliciosa que dispara un pedido
de transferencia. El navegador manda tu cookie automáticamente.

### Defensa del proyecto: token CSRF

1. `csrf.crear` genera `crypto.randomBytes(32)` y lo guarda en `req.session.tokenCsrf`.
2. `GET /token-csrf` devuelve `{ token }`.
3. En cada método que **no es GET**, `csrf.revisar` exige que el token recibido sea igual
   al de la sesión.
4. El token puede venir en:
   - header `x-csrf-token`
   - campo `_csrf` del body

Si no coincide: **403 Token CSRF inválido**.

**Por qué funciona:** otra página no puede leer el token porque no puede leer la sesión ni
el HTML de tu sitio (y `sameSite: "strict"` ayuda).

**Por qué GET no se revisa:** GET debería ser solo lectura y no cambiar nada.

**Ojo:** como el token vive en la sesión, un cliente que use solo JWT **igual necesita la
cookie de sesión** y pedir `GET /token-csrf` antes de un POST o DELETE.

---

## 16. XSS y escape

**En una frase:** XSS es inyectar código JavaScript malicioso en un sitio; se evita
escapando los caracteres peligrosos.

La función `escapar()` convierte:

| Carácter | Se convierte en |
|---|---|
| `&` | `&amp;` |
| `<` | `&lt;` |
| `>` | `&gt;` |
| `"` | `&quot;` |
| `'` | `&#39;` |

- También hace `trim()` para sacar espacios de los costados.
- **Efecto secundario:** el correo se guarda ya escapado. Un correo con `&` queda como
  `&amp;` en la lista. Es consistente entre registro y login, pero se ve raro.

---

## 17. Fuerza bruta y límite de intentos

**En una frase:** fuerza bruta es probar muchas contraseñas; el proyecto bloquea la cuenta
después de varios fallos.

En `middlewares/limite.js`:

- Máximo: **5 intentos fallidos**.
- Bloqueo: **15 minutos**.
- Se cuenta **por correo**, no por IP.
- Cada fallo se anota en `registroFallos` con correo y fecha (lo ve el admin).
- Un login exitoso borra la ficha con `limpiar(correo)`.
- Si el correo está bloqueado, responde **429**.

**Debilidades:**

- Se puede esquivar rotando correos.
- Se reinicia al reiniciar el servidor.
- `registroFallos` crece sin límite (posible consumo de memoria).
- No hay límite por IP.

Mejoras: limitar también por IP, usar un store compartido, agregar backoff, limitar el
tamaño del registro.

---

## 18. Flujos clave (para poder contarlos)

### Registro

1. `GET /token-csrf` → crea sesión y devuelve token.
2. `POST /registro` con JSON + `x-csrf-token`.
3. Se valida que sean textos, se escapa el correo, se exige `@` y contraseña de 6+.
4. Se busca correo duplicado.
5. `bcrypt.hashSync(contrasena, 10)`.
6. Se guarda con `id: nuevoId()` y `rol: "usuario"`.

### Login con cookie

1. `limite.revisar` (¿bloqueado?).
2. Buscar usuario y comparar con `bcrypt.compareSync`.
3. Si falla: `registrarFallo` y **401**.
4. Si acierta: `limpiar`, guardar `req.session.usuario` y responder.

Después `GET /perfil-cookie` pasa por `roles.estarLogueado`.

### Login con JWT

1. Mismas validaciones y bcrypt.
2. Si `tipo === "jwt"`, `crearToken(usuario)`.
3. Devuelve `{ token }`.
4. El cliente lo usa en `Authorization: Bearer <token>`.
5. `GET /perfil-jwt` verifica y descifra el correo.

### Logout

Solo para cookie:

1. CSRF (es POST).
2. `req.session.destroy()`.
3. `res.clearCookie("connect.sid")`.

No existe logout con JWT.

---

## 19. Tabla de rutas

| Método | Ruta | Protección | Qué hace |
|---|---|---|---|
| GET | `/` | — | Página principal. |
| GET | `/pagina-registro` | — | Formulario de registro. |
| GET | `/pagina-login` | — | Formulario de login. |
| GET | `/token-csrf` | — | Devuelve el token de la sesión. |
| POST | `/registro` | CSRF | Crea usuario con rol `"usuario"`. |
| POST | `/login` | CSRF + límite | Login con cookie o JWT según `tipo`. |
| POST | `/logout` | CSRF | Cierra la sesión. |
| GET | `/perfil-cookie` | `estarLogueado` | Devuelve el usuario de la sesión. |
| GET | `/perfil-jwt` | `jwt.verificar` | Devuelve el usuario del token. |
| GET | `/admin/usuarios` | admin | Lista usuarios sin hashes. |
| GET | `/admin/intentos-fallidos` | admin | Lista fallos de login. |
| DELETE | `/admin/usuarios/:id` | admin + CSRF | Borra un usuario (no a uno mismo). |
| * | cualquier otra | — | 404. |

---

## 20. Amenaza → defensa (chuleta de seguridad)

| Amenaza | Defensa en PassPort |
|---|---|
| Contraseñas en texto plano | bcrypt (costo 10). |
| Fuerza bruta | 5 fallos → 15 min de bloqueo. |
| CSRF | Token por sesión + `sameSite: "strict"`. |
| XSS en correos | `escapar()`. |
| Robo de cookie por JS | `httpOnly` (por defecto). |
| Cookie por HTTP en producción | `secure: true` en producción. |
| Escalada de privilegios | Rol fijo `"usuario"` + guardia de admin. |
| JWT manipulado | Firma HS256 + expiración 1 h. |
| Correo expuesto en el JWT | Cifrado AES-256-CBC. |
| Borrar el propio admin | Comparación `id === req.usuario.id`. |

---

## 21. Debilidades del proyecto (para examen)

1. **Todo en memoria:** se pierde al reiniciar y no escala a varios procesos.
2. **MemoryStore:** no apto para producción.
3. **Límite por correo:** se evade rotando correos; se reinicia con el proceso.
4. **`registroFallos` sin tope:** crece indefinidamente.
5. **`httpOnly` comentado:** funciona por el default, pero es frágil.
6. **Sin `session.regenerate()`:** riesgo de session fixation.
7. **JWT sin revocación:** un token robado sirve hasta 1 hora.
8. **AES-CBC sin autenticación:** lo cubre la firma del JWT; mejor usar GCM.
9. **Validación de correo mínima:** solo exige `@`.
10. **`loadEnvFile()` sin `try/catch`:** error críptico si falta `.env`.
11. **`package.json` desalineado:** `main` apunta a `index.js` y no hay `start`.
12. **`ejs` instalado sin uso:** dependencia innecesaria.
13. **Login con JWT incompleto en la UI:** muestra el token pero no lo usa.
14. **Falta Helmet, límites de body y HTTPS:** capas de endurecimiento.

---

## 22. Preguntas para repasar

1. ¿Cuál es la diferencia entre autenticación y autorización?
2. ¿Por qué se usa `next()` en un middleware?
3. ¿Qué pasa si cambiás el orden de `cookieParser()` y las rutas?
4. ¿Por qué no se guarda la contraseña, sino su hash?
5. ¿Qué diferencia hay entre hash, cifrado y firma?
6. ¿Qué ventaja tiene un JWT frente a una sesión? ¿Y qué desventaja?
7. ¿Por qué el correo dentro del JWT se cifra si el JWT ya está firmado?
8. ¿Qué es CSRF y por qué el token vive en la sesión?
9. ¿Por qué un cliente que usa solo JWT igual necesita la cookie de sesión para un DELETE?
10. ¿Qué diferencia hay entre 401 y 403?
11. ¿Qué pasa con los usuarios y las sesiones si reiniciás el servidor?
12. ¿Por qué `saveUninitialized: false` ahorra memoria?
13. ¿Qué es un IV y por qué tiene que ser aleatorio?
14. ¿Qué es la session fixation y cómo se evita?
15. ¿Por qué `sameSite: "strict"` ayuda contra CSRF?
16. ¿Por qué el registro no permite elegir el rol?
17. ¿Qué hace `escapar()` y qué efecto secundario tiene?
18. ¿Por qué un JWT no se puede revocar fácilmente?
19. ¿Qué diferencia hay entre `express.json()` y `express.urlencoded()`?
20. ¿Por qué el servidor solo funciona bien con un proceso?

---

## 23. Glosario express (una frase por concepto)

- **Servidor:** programa que escucha pedidos y responde.
- **Cliente:** navegador, `curl` o Postman.
- **Ruta:** combinación de método + URL que ejecuta una función.
- **Middleware:** función que se ejecuta antes de la ruta y puede cortar o dejar pasar.
- **`req` / `res`:** el pedido que entra y la respuesta que sale.
- **`next()`:** "seguí con el siguiente middleware".
- **Body:** contenido del pedido (JSON o formulario).
- **Header:** metadato del pedido o la respuesta.
- **Cookie:** dato que el navegador guarda y manda automáticamente.
- **Sesión:** datos del usuario guardados en el servidor y asociados a una cookie.
- **Stateful:** el servidor guarda el estado (la sesión).
- **Stateless:** el servidor no guarda el estado (el JWT lo lleva todo).
- **Hash:** huella irreversible de un dato.
- **Salt:** aleatoriedad extra antes de hashear.
- **JWT:** carnet firmado con datos y vencimiento.
- **Firma:** prueba de que un dato no fue alterado.
- **Cifrado:** ocultar un dato de forma reversible con una clave.
- **IV:** número aleatorio por cifrado para que no se repita el resultado.
- **CSRF:** ataque que aprovecha tus cookies para hacer pedidos sin que quieras.
- **XSS:** inyección de código malicioso en una página.
- **Autenticación:** confirmar quién sos.
- **Autorización:** decidir qué podés hacer.
- **Rol:** etiqueta que define los permisos (`usuario` / `administrador`).
- **Fuerza bruta:** probar muchas contraseñas hasta acertar.
- **Rate limit:** límite de intentos o pedidos.
- **Singleton:** un único objeto compartido por todos los módulos.
- **`module.exports` / `require`:** exportar e importar código entre archivos.
- **Variable de entorno:** configuración externa al código, cargada desde `.env`.
- **`process.env`:** objeto de Node con esas variables.
- **`express.static`:** servir archivos sin escribir una ruta para cada uno.
- **`express.Router`:** agrupar rutas en un archivo aparte.
- **`res.status(...)`:** elegir el código de la respuesta.
- **`res.json(...)`:** responder en JSON.
- **`res.sendFile(...)`:** responder con un archivo.

---

## 24. Las 10 preguntas más probables del ejercicio

1. **¿Por qué usaste dos formas de login (cookie y JWT)?** ¿Qué diferencia hay entre guardar el estado en el servidor y guardarlo en el token?
2. **¿Qué hace cada middleware de `servidor.js` y por qué están en ese orden?** ¿Qué pasaría si movés `cookieParser()` o `csrf.revisar`?
3. **¿Cómo funciona el token CSRF?** ¿Dónde se guarda, cómo viaja en el pedido y por qué se revisa solo en métodos que no son GET?
4. **¿Por qué las contraseñas se guardan con bcrypt y no en texto plano?** ¿Qué son el hash, el salt y el costo?
5. **¿Por qué el correo va cifrado dentro del JWT** si el token ya está firmado? ¿Qué diferencia hay entre firmar y cifrar?
6. **¿Cuál es la diferencia entre un 401 y un 403?** Dame un ejemplo de cada uno en este proyecto.
7. **¿Dónde se guardan los usuarios y las sesiones?** ¿Qué pasa si reiniciás el servidor o si corrés varios procesos?
8. **¿Cómo se protege la zona de administrador?** ¿Qué hacen `identificar`, `soloAdministrador` y `obtenerUsuario()`?
9. **¿Cómo se evita la fuerza bruta?** ¿Por qué el límite por correo es insuficiente y cómo lo mejorarías?
10. **Si tuvieras que llevar este proyecto a producción, ¿qué cambiarías primero y por qué?** (base de datos, store de sesiones, HTTPS, Helmet, revocación de JWT, validaciones...)
