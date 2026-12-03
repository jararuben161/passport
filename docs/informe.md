# Informe general del proyecto PassPort

**Fecha:** 9 de noviembre de 2026
**Alcance:** estructura de archivos y lógica de código de la aplicación Express.
**Restricción respetada:** este informe **no propone agregar librerías nuevas**. Todas las mejoras usan únicamente Node.js (módulos integrados como `fs`, `crypto`, `node:test`) y las dependencias que ya están instaladas (`express`, `express-session`, `bcryptjs`, `jsonwebtoken`).

---

## 1. Resumen ejecutivo

El proyecto está bien encaminado para ser una práctica de autenticación: separa rutas, middlewares y vistas, aplica `bcrypt`, usa sesiones con cookie, agrega JWT, CSRF y un limitador de intentos. La lógica principal **funciona**, pero hay decisiones que hoy son aceptables en localhost y riesgosas en producción.

Los problemas más importantes se concentran en cinco áreas:

1. **Estado solo en memoria**: usuarios, sesiones, intentos fallidos y el registro de fallos se pierden al reiniciar y crecen sin límite.
2. **Manejo del correo**: se guarda *escapado para HTML*, lo que corrompe el dato real y mezcla validación con presentación.
3. **Sesiones y CSRF**: no se regenera la sesión al iniciar sesión (fijación de sesión) y el token CSRF se crea para todos los visitantes, anulando el ahorro de `saveUninitialized: false`.
4. **JWT**: falta restringir el algoritmo al verificar, el cifrado usa CBC sin autenticación y la clave se deriva con un SHA-256 simple.
5. **Organización**: `servidor.js` mezcla configuración, rutas de páginas y arranque; `usuarios.js` mezcla datos, semilla de admin y generación de IDs; hay dependencias sin uso (`ejs`, `cookie-parser`).

### Tabla de prioridades

| Prioridad | Cantidad | Tema |
|---|---|---|
| **P0 – Crítico** | 6 | Persistencia, identidad del correo, fijación de sesión, CSRF, JWT, rate limiting |
| **P1 – Alto** | 9 | Bloqueo del event loop, estado mutable compartido, IDs, entorno, arranque, errores, revocación, validación, flujo JWT del cliente |
| **P2 – Medio** | 10 | Separación app/servidor, rutas de páginas, JS duplicado, respuestas, tests, comentarios, cookie explícita |
| **P3 – Bajo** | 7 | Nombres, formularios HTML, CSS, `.env.example`, 404, `urlencoded`, shorthand |

---

## 2. Estructura actual

```text
passport/
├── .env                  # secretos (ignorado por git)
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── servidor.js           # configuración + rutas de páginas + arranque
├── usuarios.js           # lista en memoria + semilla admin + generador de IDs
├── middlewares/
│   ├── csrf.js
│   ├── jwt.js
│   ├── limite.js
│   ├── roles.js
│   └── sesiones.js
├── rutas/
│   ├── autenticacion.js
│   └── admin.js
├── publico/
│   └── estilos.css
├── vistas/
│   ├── inicio.html
│   ├── login.html
│   └── registro.html
└── node_modules/
```

### Observaciones de estructura

- `usuarios.js` está en la raíz, pero es un **modelo/repositorio**. No hay carpeta `datos/` ni `config/`.
- `servidor.js` tiene tres responsabilidades: cargar entorno, definir rutas de páginas y arrancar el servidor.
- No existe `app.js`, por lo que no se puede importar la app en pruebas sin levantar el puerto.
- `package.json` declara `"main": "index.js"` (no existe) y no tiene script `start`.
- `ejs` está instalado pero **no se usa**: las vistas se envían con `res.sendFile`.
- `cookie-parser` está instalado y aplicado, pero **no se lee `req.cookies`** en ningún lado; `express-session` ya maneja sus cookies.
- No hay carpeta `docs/` (se crea con este informe), ni `pruebas/`, ni `config/`.
- La nomenclatura mezcla español (`rutas`, `publico`, `vistas`) con inglés (`middlewares`) y variables en español/inglés. No es un error, pero conviene fijar una convención.

---

## 3. Verificación de la lógica: qué está bien

Antes de las mejoras, es justo reconocer lo que ya está correcto:

| Aspecto | Estado | Comentario |
|---|---|---|
| Hash de contraseñas | ✅ | `bcrypt.hashSync` con costo 10 y `compareSync` para validar. |
| Rol en registro | ✅ | Siempre se asigna `"usuario"`, evitando escalada de privilegios. |
| Protección de `/admin` | ✅ | `identificar` + `soloAdministrador` se aplican a todo el router. |
| Auto-borrado de admin | ✅ | Se impide que el admin se elimine a sí mismo. |
| Listado de usuarios | ✅ | Copia solo `id`, `correo` y `rol`; no expone hashes. |
| Expiración de JWT | ✅ | `expiresIn: "1h"`. |
| Firma de JWT | ✅ | `jwt.sign` y `jwt.verify` con secreto. |
| CSRF en mutaciones | ✅ | Se revisa todo método distinto de `GET`. |
| Cookie de sesión | ✅ | `sameSite: "strict"`, `secure` en producción, `httpOnly` por defecto. |
| Limitador básico | ✅ | Bloqueo tras 5 fallos por 15 minutos y limpieza al acertar. |
| Orden de middlewares | ✅ | JSON/urlencoded antes de CSRF, estáticos antes de sesión. |
| 404 | ✅ | Existe un manejador final. |

La base conceptual es correcta. Los hallazgos siguientes son mejoras de robustez, seguridad y mantenibilidad, no una reescritura.

---

## 4. Hallazgos ordenados por prioridad

### P0 — Crítico (resolver primero)

#### P0-1. Todo el estado vive en memoria

**Archivos:** `usuarios.js`, `middlewares/limite.js`, `middlewares/sesiones.js`

**Problema:**
- `usuarios` es un array en memoria: al reiniciar se pierden todas las cuentas registradas.
- `intentos` y `registroFallos` también son memoria: el bloqueo y el historial se reinician.
- `express-session` usa `MemoryStore` por defecto: las sesiones se pierden al reiniciar y **no está pensado para producción**.
- `registroFallos` crece indefinidamente: cada intento fallido agrega un objeto y nunca se poda. Es un vector de agotamiento de memoria.
- `intentos` tampoco se limpia: cada correo distinto crea una ficha permanente.

**Impacto:** pérdida de datos, comportamiento distinto tras cada reinicio y consumo de memoria creciente.

**Recomendación (sin librerías nuevas):**
1. Persistir usuarios en un JSON con `fs/promises` (escritura atómica: escribir en `.tmp` y renombrar).
2. Encapsular el acceso en un repositorio: `buscarPorCorreo`, `crear`, `listar`, `eliminarPorId`.
3. Limitar `registroFallos` a los últimos N (por ejemplo 500) y podar `intentos` con TTL.
4. Para sesiones, mantener `MemoryStore` solo en desarrollo y documentarlo; si se necesita persistencia, implementar un `Store` propio con `fs` (la interfaz de `express-session` es pública) o usar un almacén externo **solo si más adelante se autoriza**.
5. Agregar `usuarios.json` a `.gitignore`.

> Nota: la persistencia en JSON es suficiente para una práctica. Si el proyecto crece a concurrencia real, el siguiente paso natural es una base de datos, pero eso queda fuera de este informe.

---

#### P0-2. El correo se guarda escapado para HTML

**Archivo:** `rutas/autenticacion.js` (función `escapar`, líneas 16–24 y su uso en 38 y 86)

**Problema:** `escapar()` convierte `&`, `<`, `>`, `"` y `'` en entidades HTML **antes de guardar** el correo. Eso significa que:
- El dato almacenado deja de ser el correo real (`a&b@x.com` se guarda como `a&amp;b@x.com`).
- El login vuelve a escapar la entrada, por lo que "funciona por casualidad", pero comparar identidades sobre datos transformados es frágil.
- Se pueden producir colisiones: el correo literal `a&amp;b@x.com` y el correo `a&b@x.com` podrían terminar con la misma representación.
- No aporta protección real: las respuestas son JSON o `textContent`, no HTML interpretado. El escape debe hacerse **al renderizar**, no al almacenar.

**Impacto:** corrupción de datos, comparaciones incorrectas y falsa sensación de seguridad.

**Recomendación:**
1. Normalizar el correo al entrar: `correo.trim().toLowerCase()`.
2. Validarlo con una expresión simple (formato y longitud máxima de 254 caracteres).
3. Guardar el correo **tal cual** (normalizado), sin entidades HTML.
4. Si algún día se renderiza HTML con ese dato, escapar en la plantilla o en la capa de presentación.
5. Eliminar `escapar()` de la lógica de autenticación.

---

#### P0-3. No se regenera la sesión al iniciar sesión

**Archivo:** `rutas/autenticacion.js` (login con cookie, líneas 118–124)

**Problema:** se escribe `req.session.usuario` sobre la sesión existente. Un atacante que haya fijado una cookie de sesión antes del login podría reutilizarla después. Es el clásico ataque de **fijación de sesión**.

**Impacto:** secuestro de sesión si el atacante logra imponer un `connect.sid` válido.

**Recomendación:** tras validar credenciales, regenerar la sesión antes de guardar al usuario:

```js
req.session.regenerate(function (error) {
  if (error) {
    return res.status(500).send("No se pudo iniciar la sesión");
  }

  req.session.usuario = {
    id: usuario.id,
    correo: usuario.correo,
    rol: usuario.rol,
  };

  // El token CSRF anterior ya no sirve: se genera uno nuevo.
  req.session.tokenCsrf = crypto.randomBytes(32).toString("hex");

  res.send("Login correcto con cookie");
});
```

Además, al hacer logout conviene destruir la sesión (ya se hace) y rotar el token CSRF.

---

#### P0-4. CSRF: comparación no constante, token para todos y ruta dentro del middleware

**Archivo:** `middlewares/csrf.js` y `servidor.js` (líneas 45–49)

**Problemas:**
1. **Comparación con `!==`**: no es tiempo constante; un atacante podría medir diferencias. Es un riesgo bajo pero evitable con `crypto.timingSafeEqual`.
2. **Se crea token para todo visitante**: `crear` asigna `req.session.tokenCsrf` en cada request. Eso **crea una sesión para visitantes anónimos**, anulando el beneficio de `saveUninitialized: false` y aumentando el uso de `MemoryStore`.
3. **`/token-csrf` está escondido dentro de un middleware**: una ruta de aplicación vive en `csrf.crear`, lo que mezcla responsabilidades y hace difícil de descubrir.
4. **El token no se compara en longitud** antes de `timingSafeEqual` (esa función lanza si los buffers miden distinto).

**Impacto:** mayor consumo de memoria, acoplamiento y una comparación no robusta.

**Recomendación:**
1. Mover `/token-csrf` a `rutas/paginas.js` (o a un router propio).
2. Crear el token solo cuando se pida explícitamente o cuando la sesión ya exista.
3. Comparar en tiempo constante:

```js
const crypto = require("crypto");

function igualesSeguro(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;

  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}
```

4. Mantener la excepción de `GET`/`HEAD`/`OPTIONS` y revisar `POST`, `PUT`, `PATCH` y `DELETE`.
5. Considerar el patrón *double-submit cookie* si se quiere evitar sesión para anónimos, pero eso ya es una decisión de diseño; con `express-session` alcanza con crear el token bajo demanda.

---

#### P0-5. Endurecimiento de JWT y del cifrado del correo

**Archivo:** `middlewares/jwt.js`

**Problemas:**
1. **`jwt.verify(token, secretoJwt)` no restringe algoritmos.** Conviene `{ algorithms: ["HS256"] }` para evitar confusión de algoritmos.
2. **AES-256-CBC sin autenticación**: CBC es maleable; no detecta manipulación por sí solo. Aunque el JWT ya está firmado, el cifrado del correo no aporta garantía de integridad propia.
3. **Derivación de clave débil**: `sha256(CLAVE_CIFRADO)` sin sal ni estiramiento. Si la frase es débil, se puede atacar por diccionario.
4. **`descifrar` no valida el formato**: si no hay `:`, `partes[1]` es `undefined` y `update` lanza; hoy lo atrapa el `catch`, pero el error es genérico.
5. **El correo cifrado dentro del JWT es redundante**: el payload ya está firmado y no es legible para un tercero sin la clave solo si se cifra, pero agrega complejidad. Si se mantiene, hacerlo bien.

**Impacto:** superficie de ataque criptográfica y errores difíciles de diagnosticar.

**Recomendación (todo con `crypto` integrado):**
1. Verificar con algoritmo explícito:
   ```js
   const contenido = jwt.verify(token, secretoJwt, { algorithms: ["HS256"] });
   ```
2. Usar **AES-256-GCM** en lugar de CBC: devuelve `iv:authTag:cifrado` y `decipher.setAuthTag()` detecta manipulación.
3. Derivar la clave con `crypto.scryptSync(process.env.CLAVE_CIFRADO, sal, 32)` y guardar la sal junto al texto cifrado.
4. Validar que el token cifrado tenga exactamente las partes esperadas antes de descifrar.
5. Firmar con `issuer` y `audience` y verificarlos también.
6. Si el objetivo es solo identificar al usuario, evaluar **no cifrar el correo**: el JWT firmado ya impide que un tercero lo modifique, y el correo no es un dato que deba viajar oculto al propio cliente.

---

#### P0-6. Limitador de intentos: claves inconsistentes, memoria sin límite y DoS por correo

**Archivos:** `middlewares/limite.js`, `rutas/autenticacion.js` (login)

**Problemas:**
1. **Clave inconsistente:** `revisar` usa `req.body.correo` **crudo**, pero `registrarFallo(correo)` recibe el correo **escapado**. Para correos normales coincide, pero con caracteres especiales el contador se separa y el bloqueo se puede eludir.
2. **Sensible a mayúsculas:** `A@x.com` y `a@x.com` son claves distintas; se puede rotar mayúsculas para evitar el bloqueo.
3. **Sin normalización:** espacios, mayúsculas y escape producen fichas diferentes para la misma persona.
4. **Memoria ilimitada:** `intentos` y `registroFallos` nunca se podan.
5. **Bloqueo por correo = DoS dirigido:** un atacante puede bloquear la cuenta de otra persona fallando 5 veces con su correo. Conviene combinar con límite por IP o aceptar el trade-off y documentarlo.
6. **No hay limpieza periódica** de fichas vencidas.

**Impacto:** el control de fuerza bruta se puede eludir y el proceso puede consumir memoria sin control.

**Recomendación:**
1. Normalizar la clave una sola vez: `correo.trim().toLowerCase()`, y usarla tanto en `revisar` como en `registrarFallo` y `limpiar`.
2. Guardar en cada ficha `ultimoFallo` y podar entradas con más de X horas de antigüedad.
3. Limitar `registroFallos` a los últimos 500 eventos.
4. Agregar un contador por IP además del correo (con `req.ip`; si hay proxy, configurar `trust proxy`).
5. Devolver `429` con `Retry-After` calculado.

---

### P1 — Alto

#### P1-1. `bcrypt` síncrono bloquea el event loop

**Archivos:** `rutas/autenticacion.js`, `usuarios.js`

`hashSync` y `compareSync` bloquean el proceso mientras calculan. Con costo 10 son milisegundos, pero bajo carga o con costo mayor se nota. `bcryptjs` ya ofrece versiones asíncronas/promesas; **no hace falta otra librería**.

**Recomendación:** usar `await bcrypt.hash(...)` y `await bcrypt.compare(...)` en rutas `async`. Para la semilla del admin, hacer el hash una vez al arrancar con `await` o mantener `hashSync` solo en el arranque (es aceptable, pero conviene documentarlo).

---

#### P1-2. El array `usuarios` se comparte y se muta desde las rutas

**Archivos:** `usuarios.js`, `rutas/autenticacion.js`, `rutas/admin.js`

Se exporta el array y las rutas hacen `push` y `splice`. Cualquier módulo puede modificarlo, y no hay una única fuente de reglas.

**Recomendación:** exportar funciones y mantener el array privado:

```js
// datos/usuarios.js
const usuarios = [];

function buscarPorCorreo(correo) { /* ... */ }
function crear({ correo, contrasenaHash, rol }) { /* ... */ }
function listar() { /* copia sin hashes */ }
function eliminarPorId(id) { /* ... */ }

module.exports = { buscarPorCorreo, crear, listar, eliminarPorId };
```

Así la validación y la persistencia quedan en un solo lugar.

---

#### P1-3. Generación de IDs frágil

**Archivo:** `usuarios.js`

`let siguienteId = 2` se reinicia al reiniciar. Sin persistencia no importa; **con persistencia provoca colisiones** (el ID 2 se reutiliza y puede pisar a un usuario existente).

**Recomendación:** al cargar los usuarios, calcular `siguienteId = max(id) + 1`. Alternativa integrada: `crypto.randomUUID()` como identificador; si se prefiere numérico, mantener el contador derivado del estado persistido.

---

#### P1-4. Carga y validación de entorno frágil

**Archivos:** `servidor.js`, `usuarios.js`

- `process.loadEnvFile()` **lanza si `.env` no existe**. En producción las variables suelen venir del sistema, sin archivo; el proceso arrancaría igual, pero hoy no está protegido.
- La validación de variables está en `servidor.js`, pero `usuarios.js` usa `ADMIN_CORREO`/`ADMIN_CONTRASENA` al importarse. Si otro archivo lo requiere sin pasar por `servidor.js`, el hash recibe `undefined` y falla.
- No hay `engines` en `package.json`; `loadEnvFile` requiere Node moderno (en este entorno hay v24, correcto, pero conviene declararlo).

**Recomendación:** crear `config/entorno.js` que:
1. Intente cargar `.env` solo si existe (`fs.existsSync`).
2. Valide todas las variables y falle con un mensaje claro.
3. Exporte un objeto `config` congelado (`Object.freeze`).
4. Sea el **primer** `require` de la app.

Agregar `"engines": { "node": ">=20.12" }` (o la versión mínima real que se decida).

---

#### P1-5. `package.json` desalineado

**Archivo:** `package.json`

- `"main": "index.js"` apunta a un archivo inexistente.
- No hay script `start`; hoy hay que ejecutar `node servidor.js` a mano.
- `"test"` solo imprime un error.

**Recomendación:**

```json
{
  "main": "servidor.js",
  "scripts": {
    "start": "node servidor.js",
    "dev": "node --watch servidor.js",
    "test": "node --test"
  }
}
```

`node --watch` y `node --test` son integrados, no librerías nuevas.

---

#### P1-6. Sin manejo central de errores

**Archivos:** todos los routers

No hay middleware de error de 4 argumentos. Un error inesperado (por ejemplo, un hash corrupto en `compareSync`, un JSON malformado, o un `throw` en un middleware) termina en la página de error por defecto de Express, con stack trace en desarrollo y respuesta inconsistente.

**Recomendación:** agregar al final de `app.js`:

```js
app.use(function (error, req, res, next) {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: "Error interno" });
});
```

Y definir un formato de respuesta uniforme (ver P2-4).

---

#### P1-7. Usuario eliminado conserva sesión y JWT activos

**Archivo:** `rutas/admin.js`

Al hacer `DELETE /admin/usuarios/:id`, se borra de la lista, pero:
- Si tenía sesión de cookie, sigue autenticado hasta que expire (1 día).
- Si tenía un JWT, sigue válido hasta 1 hora.

**Impacto:** una cuenta eliminada puede seguir operando.

**Recomendación:**
1. En cada request autenticado, verificar que el `id` siga existiendo en el repositorio (`roles.estarLogueado` / `soloAdministrador`).
2. Para JWT, además de verificar la firma, comprobar que el usuario exista.
3. Si se quiere revocación inmediata de JWT, mantener una lista de tokens revocados o una versión de usuario; es complejidad adicional, pero debe decidirse conscientemente.

---

#### P1-8. Validación de entrada débil

**Archivo:** `rutas/autenticacion.js`

- El correo solo se valida con `includes("@")`.
- No se normaliza a minúsculas ni se limita la longitud.
- La contraseña solo tiene mínimo 6; no hay máximo.
- `bcrypt` **trunca a 72 bytes**: dos contraseñas largas que compartan los primeros 72 bytes se consideran iguales. Hay que limitar explícitamente (por ejemplo 72 bytes) y avisar.
- No se valida que `req.body` exista antes de leer propiedades (aunque `typeof` lo cubre en parte).

**Recomendación:**
1. Correo: `trim`, `toLowerCase`, regex simple, máximo 254.
2. Contraseña: mínimo 8–12, máximo 72 bytes (o validar longitud en bytes UTF-8).
3. Devolver errores claros y consistentes.
4. No recortar la contraseña (los espacios pueden ser válidos), pero sí rechazar solo-espacios si se decide.

---

#### P1-9. El flujo JWT del cliente está incompleto

**Archivos:** `vistas/login.html`, `vistas/inicio.html`

El login con `tipo: "jwt"` devuelve `{ token }`, pero el navegador solo muestra el texto JSON: **no guarda el token ni lo usa** para llamar a `/perfil-jwt`. Además, ninguna vista maneja errores de red (`fetch` puede rechazar) ni revisa `respuesta.ok`.

**Impacto:** la opción "Sin estado (JWT)" no es utilizable de punta a punta desde la interfaz.

**Recomendación:**
1. Decidir dónde guardar el token. Para una práctica, `sessionStorage` es suficiente; para producción, una cookie `httpOnly` es más segura (implica más cambios).
2. Mostrar el resultado de `/perfil-jwt` usando el token.
3. Envolver los `fetch` en `try/catch` y comprobar `respuesta.ok` antes de leer el cuerpo.

---

### P2 — Medio

#### P2-1. Separar creación de app y arranque del servidor

**Archivo:** `servidor.js`

Hoy no se puede testear la app sin abrir el puerto. Separar en:
- `app.js`: crea `express`, monta middlewares y rutas, exporta `app`.
- `servidor.js`: importa `app`, valida entorno y hace `listen`.

**Beneficio:** pruebas de integración con `node:test` sin puerto fijo, y responsabilidades claras.

---

#### P2-2. Rutas de páginas fuera de `servidor.js`

Las rutas `/`, `/pagina-login`, `/pagina-registro` y `/token-csrf` son rutas de aplicación. Moverlas a `rutas/paginas.js` deja `servidor.js` solo como composición.

---

#### P2-3. JavaScript del cliente duplicado en las tres vistas

**Archivos:** `vistas/*.html`

Las tres vistas repiten:
```js
const pedidoToken = await fetch("/token-csrf");
const datosToken = await pedidoToken.json();
```

**Recomendación:** extraer `publico/app.js` con una función `pedirTokenCsrf()` y un helper `enviarJson(url, datos)`, y referenciarlo desde las vistas. Reduce duplicación y centraliza el manejo de errores.

---

#### P2-4. Respuestas con formatos mezclados

Hay respuestas en texto plano (`res.send("Usuario registrado")`), en JSON (`res.json(...)`) y códigos de estado variados. El cliente no siempre sabe qué esperar.

**Recomendación:** definir un contrato simple, por ejemplo:
- Éxito: `{ "ok": true, "datos": ... }`
- Error: `{ "ok": false, "error": "mensaje" }`

No es obligatorio, pero facilita el cliente y las pruebas. Si se mantiene texto plano, al menos documentarlo.

---

#### P2-5. Sin pruebas automatizadas

No hay tests. Las piezas más testeables son puras y no requieren red:
- `escapar` (mientras exista) / normalización de correo.
- `limite.revisar`, `registrarFallo`, `limpiar`.
- `cifrar`/`descifrar`.
- Validación de correo y contraseña.

**Recomendación:** usar `node:test` + `node:assert` (integrados). Con `"test": "node --test"` no se agrega ninguna dependencia.

---

#### P2-6. Comentarios excesivos y redundantes

Casi todas las líneas tienen un comentario explicativo, a veces describiendo sintaxis (`/// split corta un texto...`). Para aprender está bien, pero para mantener el código genera ruido y comentarios desactualizados.

**Recomendación:** conservar comentarios de **intención** y **decisiones de seguridad**; mover explicaciones didácticas a `docs/`. No comentar lo obvio.

---

#### P2-7. `httpOnly` comentado y cookie con nombre hardcodeado

**Archivos:** `middlewares/sesiones.js`, `rutas/autenticacion.js`

- `httpOnly` está comentado, pero `express-session` lo pone en `true` por defecto. El comentario sugiere que está desactivado cuando no lo está. Conviene dejarlo explícito.
- `res.clearCookie("connect.sid")` hardcodea el nombre. Si se cambia `name` en la configuración, el logout deja de borrar la cookie correcta.

**Recomendación:** exportar el nombre de la cookie desde `sesiones.js` (o definirlo en `config`) y usar `httpOnly: true` explícito.

---

#### P2-8. `trust proxy` no configurado

Si la app corre detrás de un proxy/HTTPS, `secure: true` puede impedir que la cookie se envíe, y `req.ip` sería la del proxy. No es un problema en localhost, pero debe decidirse antes de producción.

**Recomendación:** documentar y, si aplica, `app.set("trust proxy", 1)`.

---

#### P2-9. `verFallos` devuelve la referencia interna

**Archivo:** `middlewares/limite.js`

`return registroFallos` expone el array mutable; un consumidor podría modificarlo. Además, si crece, la respuesta JSON crece sin límite.

**Recomendación:** devolver una copia (`registroFallos.slice()`) y aplicar el tope de P0-1/P0-6.

---

#### P2-10. Detalles de arranque

**Archivo:** `servidor.js`

- El log dice `http://localhost:3000` aunque `PUERTO` pueda ser otro.
- No se maneja el evento `error` de `listen` (puerto ocupado).
- No hay cierre ordenado (`SIGINT`/`SIGTERM`).

**Recomendación:** usar `puerto` en el mensaje, manejar `server.on("error")` y cerrar el servidor en señales.

---

### P3 — Bajo

#### P3-1. Nombres y convención

- `publico` vs. `public`, `rutas` vs. `routes`, `middlewares` (inglés) en un proyecto en español.
- `usuarios.js` en la raíz debería vivir en `datos/`.
- `datos` como nombre de importación de `usuarios.js` es ambiguo.

**Recomendación:** fijar una convención (todo español o todo inglés) y renombrar en una sola pasada. No mezclar.

#### P3-2. Formularios HTML incompletos

**Archivos:** `vistas/*.html`

- Los `<label>` no tienen `for` ni los inputs `id`/`name` asociados correctamente (los `id` existen, pero falta `for`).
- Falta `type="email"`, `required`, `autocomplete="email"` / `"current-password"` / `"new-password"`.
- El formulario de registro permite enviar vacío hasta que el servidor responde.

**Recomendación:** agregar atributos nativos de validación y accesibilidad. No requiere librerías.

#### P3-3. `express.urlencoded` sin uso

**Archivo:** `servidor.js`

Los formularios envían JSON por `fetch`, así que `express.urlencoded({ extended: false })` no se usa. Puede mantenerse por si se agrega un formulario HTML tradicional, pero conviene documentarlo o quitarlo.

#### P3-4. Dependencias sin uso

`ejs` y `cookie-parser` no se usan en el código del proyecto (verificado). Se pueden quitar de `package.json` para reducir superficie y tiempo de instalación. **No es agregar librerías, es eliminar las que sobran.**

#### P3-5. `.env.example` incompleto

No indica que `SESSION_SECRET`, `JWT_SECRET` y `CLAVE_CIFRADO` deben ser **distintos**, ni que en producción no se debe usar `NODE_ENV=development`.

**Recomendación:** agregar comentarios y valores de ejemplo que no parezcan reales.

#### P3-6. 404 sin negociación de contenido

**Archivo:** `servidor.js`

`res.status(404).send("Ruta no encontrada")` devuelve texto incluso para rutas de API. Es aceptable, pero podría devolver JSON si `req.accepts("json")`.

#### P3-7. Estilo menor

- Se puede usar shorthand en los `module.exports` (`{ usuarios, nuevoId }`).
- `escapar` podría llamarse `escaparHtml` para dejar claro su propósito (aunque la recomendación es eliminarla de la autenticación).
- Unificar el uso de `let`/`const` donde corresponda.

---

## 5. Estructura de archivos recomendada

```text
passport/
├── .env
├── .env.example
├── .gitignore                  # .env, node_modules, datos/usuarios.json
├── package.json                # main: servidor.js, scripts start/dev/test
├── servidor.js                 # solo arranque: listen, señales, errores
├── app.js                      # crea express, monta middlewares y rutas
├── config/
│   └── entorno.js              # carga y valida variables, exporta config congelado
├── datos/
│   ├── usuarios.js             # repositorio: buscar, crear, listar, eliminar
│   └── usuarios.json           # persistencia (ignorada por git)
├── middlewares/
│   ├── sesiones.js             # configuración de sesión + nombre de cookie
│   ├── csrf.js                 # crear/revisar token (sin rutas)
│   ├── jwt.js                  # firmar/verificar + cifrado GCM
│   ├── limite.js               # rate limit con claves normalizadas y poda
│   └── roles.js                # estarLogueado / soloAdministrador
├── rutas/
│   ├── paginas.js              # /, /pagina-login, /pagina-registro, /token-csrf
│   ├── autenticacion.js        # /registro, /login, /logout, /perfil-*
│   └── admin.js                # /admin/*
├── publico/
│   ├── estilos.css
│   └── app.js                  # helpers de fetch/CSRF compartidos por las vistas
├── vistas/
│   ├── inicio.html
│   ├── login.html
│   └── registro.html
├── docs/
│   └── informe.md
└── pruebas/
    ├── limite.test.js
    ├── jwt.test.js
    └── validacion.test.js
```

### Por qué esta estructura

- **`config/`** centraliza el entorno y evita que cualquier módulo lea `process.env` en el momento equivocado.
- **`datos/`** separa el repositorio de las rutas y permite cambiar la persistencia sin tocar la autenticación.
- **`app.js` + `servidor.js`** permite testear la app sin abrir un puerto.
- **`rutas/paginas.js`** saca de `servidor.js` las rutas de vistas y `/token-csrf`.
- **`publico/app.js`** elimina la duplicación de `fetch` y CSRF en las tres vistas.
- **`pruebas/`** usa el runner integrado de Node.

---

## 6. Roadmap de refactorización sugerido

### Fase 0 — Limpieza rápida (bajo riesgo)
1. Corregir `package.json`: `main`, `start`, `dev`, `test`, `engines`.
2. Quitar `ejs` y `cookie-parser` si se confirma que no se usarán.
3. Corregir el mensaje de arranque para usar `puerto`.
4. Agregar `usuarios.json` a `.gitignore` cuando exista persistencia.

### Fase 1 — Seguridad (P0)
1. Normalizar y validar el correo; eliminar `escapar()` del almacenamiento.
2. Regenerar sesión en login y rotar CSRF.
3. Comparación CSRF en tiempo constante; token bajo demanda; mover `/token-csrf` a rutas.
4. Endurecer JWT: `algorithms`, GCM, `scrypt`, validación de partes.
5. Normalizar claves del limitador y podar memoria.

### Fase 2 — Estado y persistencia (P0/P1)
1. Crear `datos/usuarios.js` como repositorio.
2. Persistir en JSON con escritura atómica.
3. Derivar `siguienteId` del estado cargado.
4. Verificar existencia del usuario en cada request autenticado.
5. Definir qué hacer con `MemoryStore` (documentar o implementar store propio).

### Fase 3 — Estructura (P2)
1. Separar `app.js` y `servidor.js`.
2. Crear `rutas/paginas.js`.
3. Extraer `publico/app.js`.
4. Unificar formato de respuestas.
5. Agregar middleware de errores.

### Fase 4 — Calidad (P2/P3)
1. Agregar pruebas con `node:test` para lógica pura.
2. Limpiar comentarios didácticos y moverlos a `docs/`.
3. Mejorar formularios HTML (accesibilidad y validación nativa).
4. Revisar `trust proxy` y despliegue.

---

## 7. Checklist de verificación posterior

- [ ] El correo se guarda normalizado y sin entidades HTML.
- [ ] Dos correos que difieren solo en mayúsculas se consideran el mismo.
- [ ] La sesión cambia de ID después del login.
- [ ] El token CSRF anterior deja de servir después del login.
- [ ] Un POST sin token CSRF devuelve 403; uno con token válido pasa.
- [ ] Un JWT firmado con otro algoritmo es rechazado.
- [ ] Un texto cifrado manipulado falla al descifrarse (GCM).
- [ ] Un usuario eliminado ya no puede usar su sesión ni su JWT.
- [ ] El limitador cuenta igual con mayúsculas/espacios y no crece sin límite.
- [ ] Reiniciar el servidor conserva los usuarios registrados.
- [ ] `npm start` funciona y `npm test` ejecuta pruebas.
- [ ] No quedan dependencias sin uso.
- [ ] `GET /ruta-inexistente` devuelve 404 y no filtra stack traces.

---

## 8. Conclusión

La lógica de autenticación está bien planteada y las piezas están razonablemente separadas para un proyecto de práctica. Las mejoras más rentables son, en orden:

1. **Corregir la identidad del correo** (normalizar, no escapar al guardar).
2. **Regenerar la sesión al login** y endurecer CSRF.
3. **Sacar el estado de la memoria** y encapsular el repositorio de usuarios.
4. **Endurecer JWT** y normalizar el rate limiting.
5. **Reorganizar archivos** (`config/`, `datos/`, `app.js`, `rutas/paginas.js`, `publico/app.js`, `pruebas/`).

Ninguna de estas recomendaciones requiere instalar una librería nueva: alcanza con módulos integrados de Node y las dependencias actuales. Aplicadas en ese orden, reducen riesgo y mejoran la mantenibilidad sin reescribir el proyecto.
