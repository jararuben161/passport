# PassPort — Resumen del código

## 1. ¿Qué es este proyecto?

Es una aplicación web didáctica de **autenticación** hecha con **Node.js + Express 5**. Permite:

- Registrar usuarios (correo + contraseña).
- Iniciar sesión de **dos formas distintas**: con **cookie de sesión** o con **JWT**.
- Cerrar sesión.
- Consultar el perfil propio.
- Que un **administrador** vea usuarios, vea los intentos fallidos de login y elimine usuarios.

No usa base de datos: **todo vive en memoria** (arreglos y objetos de JavaScript). Al reiniciar el servidor, los usuarios registrados y los intentos fallidos desaparecen; solo queda el administrador inicial, que se vuelve a crear desde el `.env`.

---

## 2. Tecnologías

| Pieza | Para qué se usa |
|---|---|
| **Node.js** (probado con v24) | Ejecuta el servidor. Usa `process.loadEnvFile()` (requiere Node ≥ 20.12). |
| **Express 5** | Framework HTTP: rutas y middlewares. |
| **express-session** | Sesiones con cookie (`connect.sid`), guardadas en memoria. |
| **cookie-parser** | Lee las cookies que llegan. |
| **bcryptjs** | Hashea contraseñas (costo 10). |
| **jsonwebtoken** | Crea y verifica los JWT (firma HS256, vence en 1 h). |
| **crypto** (incluido en Node) | Token CSRF aleatorio y cifrado AES-256-CBC del correo dentro del JWT. |
| **HTML + CSS + JavaScript** | Vistas estáticas y formularios con `fetch`. |
| **ejs** | Está instalado en `package.json`, pero **no se usa**: las vistas son `.html` servidas con `sendFile`. |

---

## 3. Estructura de archivos

```text
passport/
├── servidor.js              # Punto de entrada: arma la cadena de middlewares y rutas
├── usuarios.js              # "Base de datos" en memoria + generador de IDs
├── package.json
├── .env / .env.example      # Secretos y configuración
├── middlewares/
│   ├── sesiones.js          # Configuración de express-session y su cookie
│   ├── csrf.js              # Crea y valida el token CSRF
│   ├── jwt.js               # Cifra el correo, crea y verifica el JWT
│   ├── limite.js            # Bloqueo tras 5 intentos fallidos (15 min)
│   └── roles.js             # Guardias: estarLogueado / soloAdministrador
├── rutas/
│   ├── autenticacion.js     # /registro, /login, /logout, /perfil-cookie, /perfil-jwt
│   └── admin.js             # /admin/usuarios, /admin/intentos-fallidos, DELETE /admin/usuarios/:id
├── vistas/
│   ├── inicio.html          # Página principal con enlaces
│   ├── registro.html        # Formulario de registro
│   └── login.html           # Formulario de login (elige cookie o JWT)
└── publico/
    └── estilos.css          # Estilos (se sirve en /estilos.css)
```

### Responsabilidad de cada archivo

| Archivo | Responsabilidad |
|---|---|
| `servidor.js` | Valida variables de entorno, monta middlewares en orden, sirve vistas y conecta los routers. |
| `usuarios.js` | Crea el admin inicial con la contraseña hasheada y entrega IDs autoincrementales. Exporta el arreglo `usuarios` (singleton compartido). |
| `middlewares/sesiones.js` | Configura la cookie: `sameSite: "strict"`, `secure` solo en producción, dura 1 día. |
| `middlewares/csrf.js` | Un token aleatorio por sesión; lo entrega en `GET /token-csrf`; exige `x-csrf-token` (o `_csrf`) en todo método que no sea GET. |
| `middlewares/jwt.js` | Cifra/descifra el correo (AES-256-CBC) y crea/verifica el token con `Authorization: Bearer ...`. |
| `middlewares/limite.js` | Cuenta fallos por correo, bloquea 15 min al llegar a 5 y guarda un registro global de fallos. |
| `middlewares/roles.js` | Averigua el usuario (`req.usuario` o `req.session.usuario`) y aplica 401/403 según corresponda. |
| `rutas/autenticacion.js` | Registro, login (cookie o JWT), logout y perfiles. |
| `rutas/admin.js` | Todo pasa por `identificar` (JWT opcional) y `soloAdministrador`. |

---

## 4. Arranque del servidor

```mermaid
flowchart TD
    A["node servidor.js"] --> B["process.loadEnvFile() lee .env"]
    B --> C{"¿Están SESSION_SECRET,<br/>JWT_SECRET, CLAVE_CIFRADO,<br/>ADMIN_CORREO, ADMIN_CONTRASENA?"}
    C -- "No" --> D["console.log y process.exit(1)"]
    C -- "Sí" --> E["require de piezas y rutas"]
    E --> F["usuarios.js hashea la contraseña<br/>del admin con bcrypt (costo 10)"]
    F --> G["app.use(...) middlewares en orden"]
    G --> H["app.listen(puerto)"]
    H --> I["http://localhost:3000"]
```

> ⚠️ `process.loadEnvFile()` lanza una excepción si el archivo `.env` no existe. No está envuelto en `try/catch`, así que sin `.env` el proceso se cae antes de llegar a la validación de variables.

---

## 5. Orden de los middlewares (muy importante)

El orden en `servidor.js` define **en qué orden viaja cada pedido**:

```mermaid
flowchart LR
    A[Pedido] --> B["express.json()"]
    B --> C["express.urlencoded()"]
    C --> D["cookieParser()"]
    D --> E["express.static(publico)"]
    E --> F["sesiones (express-session)"]
    F --> G["csrf.crear"]
    G --> H["csrf.revisar"]
    H --> I["Rutas de autenticación"]
    I --> J["Rutas /admin"]
    J --> K["GET / (inicio)"]
    K --> L["404 Ruta no encontrada"]
```

| # | Middleware | Qué hace |
|---|---|---|
| 1 | `express.json()` | Convierte el body JSON en `req.body`. |
| 2 | `express.urlencoded()` | Convierte formularios HTML clásicos. |
| 3 | `cookieParser()` | Convierte las cookies en `req.cookies`. |
| 4 | `express.static("publico")` | Sirve `/estilos.css` y cualquier archivo público. |
| 5 | `sesiones` | Crea/lee la sesión a partir de la cookie `connect.sid` y deja `req.session`. |
| 6 | `csrf.crear` | Si no hay `req.session.tokenCsrf`, genera 32 bytes aleatorios en hex. Si la ruta es `/token-csrf`, responde `{ token }` y corta ahí. |
| 7 | `csrf.revisar` | Si el método no es GET, exige que el token recibido coincida; si no, responde **403**. |
| 8 | Rutas | Registro/login/logout/perfiles y `/admin`. |

Detalle clave: **el token CSRF se guarda en la sesión**, así que el cliente primero hace `GET /token-csrf` (eso crea la sesión y la cookie) y después manda el token en el encabezado `x-csrf-token` o en el campo `_csrf`.

---

## 6. Flujos principales

### 6.1 Registro

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Servidor
    N->>S: GET /token-csrf
    S-->>N: { token } + cookie connect.sid
    N->>S: POST /registro (JSON + x-csrf-token)
    S->>S: csrf.revisar compara tokens
    S->>S: valida tipos, escapa HTML, exige "@" y contraseña ≥ 6
    S->>S: busca correo duplicado en usuarios
    S->>S: bcrypt.hashSync(contrasena, 10)
    S->>S: push { id: nuevoId(), correo, contrasenaHash, rol: "usuario" }
    S-->>N: "Usuario registrado"
```

Puntos finos:
- `escapar()` convierte `& < > " '` en entidades HTML. El correo **se guarda ya escapado**, así que un correo con `&` queda almacenado como `&amp;` (consistente entre registro y login, pero se ve raro en la API).
- El rol **siempre** es `"usuario"`: no se puede pedir ser administrador desde el registro.
- Los IDs salen de `nuevoId()`, que arranca en 2 porque el 1 es el admin.

### 6.2 Login con cookie (sesión)

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Servidor
    N->>S: GET /token-csrf
    S-->>N: token CSRF
    N->>S: POST /login {correo, contrasena, tipo:"cookie"}
    S->>S: limite.revisar (¿bloqueado?)
    S->>S: busca usuario + bcrypt.compareSync
    alt credenciales malas
        S->>S: limite.registrarFallo(correo)
        S-->>N: 401 "Correo o contraseña incorrectos"
    else credenciales OK
        S->>S: limite.limpiar(correo)
        S->>S: req.session.usuario = {id, correo, rol}
        S-->>N: "Login correcto con cookie" + cookie de sesión
    end
```

Después, `GET /perfil-cookie` pasa por `roles.estarLogueado`, que lee `req.session.usuario` y lo devuelve como JSON.

### 6.3 Login con JWT (sin estado)

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Servidor
    N->>S: POST /login {correo, contrasena, tipo:"jwt"}
    S->>S: mismas validaciones + bcrypt
    S->>S: crearToken(usuario)
    Note over S: payload = {id, rol, datos: AES(correo)}<br/>firmado con JWT_SECRET, expira en 1 h
    S-->>N: { token }
    N->>S: GET /perfil-jwt (Authorization: Bearer <token>)
    S->>S: jwt.verify + descifrar(correo)
    S-->>N: { id, rol, correo }
```

Cómo se arma el JWT:

```text
payload = {
  id: 1,
  rol: "administrador",
  datos: "ivHex:hexCifrado"   ← correo cifrado con AES-256-CBC
}
firma  = HS256(payload, JWT_SECRET)
expira = 1 hora
```

- La clave de cifrado es `sha256(CLAVE_CIFRADO)` → 32 bytes exactos para AES-256.
- Cada cifrado usa un **IV aleatorio de 16 bytes**, así el mismo correo nunca produce el mismo texto cifrado.
- El JWT **no se guarda en el servidor**: no hay forma de revocarlo antes de que venza (logout con JWT no existe).
- La página de login actual muestra el token como texto y **no lo guarda**; para usar JWT hay que probarlo con `curl`/Postman.

### 6.4 Logout

Solo funciona para la sesión con cookie:

1. Se exige CSRF (es POST).
2. `req.session.destroy()` borra la sesión del servidor (y con ella el token CSRF).
3. `res.clearCookie("connect.sid")` borra la cookie del navegador.

### 6.5 Peticiones a `/admin`

```mermaid
flowchart TD
    A["Pedido a /admin/*"] --> B["identificar"]
    B --> C{"¿Trae header Authorization?"}
    C -- "Sí" --> D["jwt.verificar<br/>401 si es inválido"]
    C -- "No" --> E["sigue (puede venir con cookie)"]
    D --> F["roles.soloAdministrador"]
    E --> F
    F --> G{"¿Hay usuario?"}
    G -- "No" --> H["401 Tenés que iniciar sesión"]
    G -- "Sí" --> I{"rol === administrador?"}
    I -- "No" --> J["403 Solo para administradores"]
    I -- "Sí" --> K["req.usuario = usuario y next()"]
```

Así el admin puede entrar **con cookie o con JWT**. `roles.obtenerUsuario()` primero mira `req.usuario` (lo deja el JWT) y si no, `req.session.usuario`.

---

## 7. Datos en memoria

```mermaid
erDiagram
    USUARIO {
        number id
        string correo
        string contrasenaHash
        string rol
    }
    FICHA_INTENTOS {
        number cantidad
        number bloqueadoHasta
    }
    REGISTRO_FALLOS {
        string correo
        string fecha
    }

    USUARIO ||--o{ FICHA_INTENTOS : "se indexa por correo"
    USUARIO ||--o{ REGISTRO_FALLOS : "genera fallos"
```

Ejemplo del estado real:

```js
// usuarios.js
usuarios = [
  { id: 1, correo: "admin@passport.com", contrasenaHash: "$2b$10$...", rol: "administrador" },
  { id: 2, correo: "ana@mail.com",       contrasenaHash: "$2b$10$...", rol: "usuario" },
];
siguienteId = 3;

// middlewares/limite.js
intentos = {
  "ana@mail.com": { cantidad: 5, bloqueadoHasta: 1700000000000 },
};
registroFallos = [
  { correo: "ana@mail.com", fecha: "2026-11-09T12:00:00.000Z" },
];
```

Consecuencias:
- Reiniciar el servidor **borra todo** (usuarios, sesiones, bloqueos).
- `registroFallos` crece sin límite: es un posible consumo de memoria.
- Solo funciona bien con **un proceso**; con varios (cluster/PM2) cada uno tendría su propia lista y sus propias sesiones.

---

## 8. Tabla de rutas

| Método | Ruta | Middlewares | Qué hace |
|---|---|---|---|
| GET | `/` | — | Sirve `vistas/inicio.html`. |
| GET | `/pagina-registro` | — | Sirve el formulario de registro. |
| GET | `/pagina-login` | — | Sirve el formulario de login. |
| GET | `/token-csrf` | `csrf.crear` | Devuelve `{ token }` de la sesión actual. |
| POST | `/registro` | CSRF | Crea un usuario con rol `"usuario"`. |
| POST | `/login` | CSRF + `limite.revisar` | Login con cookie o JWT según `tipo`. |
| POST | `/logout` | CSRF | Destruye la sesión y borra `connect.sid`. |
| GET | `/perfil-cookie` | `roles.estarLogueado` | Devuelve el usuario de la sesión. |
| GET | `/perfil-jwt` | `jwt.verificar` | Devuelve el usuario del token. |
| GET | `/admin/usuarios` | `identificar` + `soloAdministrador` | Lista usuarios **sin** hashes. |
| GET | `/admin/intentos-fallidos` | idem | Lista el registro de fallos. |
| DELETE | `/admin/usuarios/:id` | idem + CSRF | Borra un usuario (no a uno mismo). |
| * | cualquier otra | — | 404 `"Ruta no encontrada"`. |

> Ojo: `DELETE /admin/usuarios/:id` también pasa por `csrf.revisar` (no es GET), así que necesita `x-csrf-token`. Y como el token vive en la sesión, un cliente que use solo JWT igualmente necesita la cookie de sesión + `GET /token-csrf`.

---

## 9. Seguridad: lo que ya está resuelto

| Amenaza | Defensa en el código |
|---|---|
| Contraseñas robadas en texto plano | `bcrypt.hashSync` (costo 10) y `compareSync`. |
| Fuerza bruta | 5 fallos → bloqueo 15 min por correo (`limite.js`). |
| CSRF | Token aleatorio por sesión + `sameSite: "strict"` + validación en todo método no GET. |
| XSS en correos | `escapar()` reemplaza `& < > " '`. |
| Secuestro de cookie por JS | `httpOnly` queda en su valor por defecto (`true`) en express-session. |
| Cookie por HTTP en producción | `secure: true` cuando `NODE_ENV === "production"`. |
| Escalada de privilegios | El registro fija `rol: "usuario"`; `/admin` exige rol administrador. |
| Manipulación del JWT | Firma HS256 con `JWT_SECRET` y expiración de 1 h. |
| Correo expuesto en el JWT | Se cifra con AES-256-CBC antes de firmar. |
| Borrar al propio admin | `DELETE` compara `id === req.usuario.id`. |

---

## 10. Puntos débiles y mejoras sugeridas

| # | Problema | Por qué importa | Mejora |
|---|---|---|---|
| 1 | Todo en memoria | Se pierde al reiniciar y no escala a varios procesos. | Usar SQLite/Postgres y un store de sesiones (Redis). |
| 2 | `MemoryStore` de express-session | El propio paquete avisa que no es para producción. | `connect-redis` o `connect-sqlite3`. |
| 3 | Límite por correo, en memoria | Se evade rotando correos; se reinicia con el proceso. | Limitar también por IP, usar store compartido, sumar backoff. |
| 4 | `registroFallos` sin tope | Crecimiento indefinido de memoria. | Guardar en DB o limitar a N entradas (ring buffer). |
| 5 | `httpOnly` comentado | Funciona por el default, pero es frágil si se cambia la config. | Dejarlo explícito: `httpOnly: true`. |
| 6 | Sin `req.session.regenerate()` al login | Riesgo de *session fixation*. | Regenerar la sesión y volver a crear el token CSRF tras autenticar. |
| 7 | JWT sin revocación | Un token robado sirve hasta 1 h. | Expiración corta + refresh token + lista `jti` revocados. |
| 8 | AES-256-CBC sin autenticación | CBC no detecta manipulación por sí solo (aquí lo cubre la firma del JWT). | Usar AES-256-GCM con *auth tag*. |
| 9 | Validación de correo mínima | Solo exige `@`. | Regex razonable o librería de validación. |
| 10 | `process.loadEnvFile()` sin `try/catch` | Sin `.env`, el error es críptico. | Envolver y mostrar un mensaje claro. |
| 11 | `package.json` desalineado | `main` apunta a `index.js` (no existe) y no hay script `start`. | `"main": "servidor.js"` y `"start": "node servidor.js"`. |
| 12 | `ejs` instalado sin uso | Dependencia innecesaria. | Quitarlo o migrar las vistas a EJS. |
| 13 | Login con JWT incompleto en la UI | La página muestra el token pero no lo usa. | Guardarlo y mandar `Authorization: Bearer` en las llamadas. |
| 14 | Sin Helmet / límites de body / HTTPS | Faltan capas de endurecimiento. | `helmet`, `express-rate-limit`, HTTPS detrás de proxy. |

---

## 11. Cómo ejecutarlo

1. Crear `.env` copiando `.env.example` y completar los valores.
2. Instalar dependencias:

```bash
npm install
```

3. Arrancar (hoy no hay script `start`):

```bash
node servidor.js
```

4. Abrir `http://localhost:3000`.

### Prueba rápida de los dos tipos de login

Con cookie (navegador): entrar por `/pagina-login`, elegir “Persistente (cookie)” y luego abrir `/perfil-cookie`.

Con JWT (terminal):

```bash
# 1) Obtener token CSRF y guardar la cookie de sesión
curl -c cookies.txt http://localhost:3000/token-csrf

# 2) Login pidiendo JWT (pegar el token CSRF obtenido)
curl -b cookies.txt -H "Content-Type: application/json" \
     -H "x-csrf-token: <TOKEN>" \
     -d '{"correo":"admin@passport.com","contrasena":"<CLAVE>","tipo":"jwt"}' \
     http://localhost:3000/login

# 3) Usar el JWT devuelto
curl -H "Authorization: Bearer <JWT>" http://localhost:3000/perfil-jwt
```

---

## 12. Resumen en una frase

**PassPort** es un servidor Express que guarda usuarios en memoria, protege las contraseñas con bcrypt, ofrece dos mecanismos de autenticación (cookie de sesión y JWT con el correo cifrado), y envuelve todo con defensas CSRF, control de intentos fallidos y guardias por rol para la zona de administración.
