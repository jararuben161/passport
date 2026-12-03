# passport

Aplicación web de autenticación con Node.js y Express: registro, inicio de sesión con cookie o con JWT, roles y varias protecciones contra ataques comunes.

## Introducción

Iniciar sesión parece simple, pero es una de las partes más delicadas de una aplicación: si se hace mal, se filtran contraseñas, se roban sesiones o alguien prueba claves hasta acertar.

Este proyecto implementa un sistema de autenticación completo desde cero, usando dos métodos distintos de sesión para entender sus diferencias, y aplicando medidas de seguridad en cada paso.

## Desarrollo

### Herramientas

| Herramienta | Para qué se usó |
|---|---|
| Node.js y Express 5 | Servidor, rutas y middlewares |
| express-session y session-file-store | Sesiones con cookie, guardadas en archivos del disco |
| bcryptjs | Guardar las contraseñas como hash, nunca en texto plano |
| jsonwebtoken | Crear y verificar tokens JWT |
| crypto (de Node) | Token CSRF aleatorio y cifrado del correo dentro del JWT |
| HTML, CSS y JavaScript | Páginas de inicio, registro y login |

### Funcionalidades

- **Registro** con validaciones (texto válido, correo con arroba, contraseña de largo mínimo, correo no repetido). El rol siempre es `usuario`.
- **Login de dos formas:** con cookie de sesión o con JWT.
- **Perfil** propio, consultable con cualquiera de los dos métodos.
- **Cierre de sesión.**
- **Zona de administración:** ver usuarios, ver intentos fallidos de login y eliminar usuarios. Solo para el rol `administrador`.

### Seguridad aplicada

| Amenaza | Medida |
|---|---|
| Robo de contraseñas | Hash con bcrypt (costo 10) |
| Robo de la cookie desde el navegador | Cookie `httpOnly`, `sameSite: strict` y `secure` en producción |
| Pedidos falsos desde otro sitio (CSRF) | Token aleatorio por sesión, obligatorio en todo pedido que cambia datos |
| Fuerza bruta | Bloqueo de 15 minutos tras 5 intentos fallidos (error 429) |
| Lectura del contenido del JWT | El correo viaja cifrado (AES-256-CBC) y el token vence en 1 hora |
| Acceso a funciones de administrador | Guardia de roles: 401 si no hay sesión, 403 si no es administrador |
| Secretos en el código | Todo se lee desde `.env`; el servidor no arranca si falta alguno |

### Cómo funciona

Cada pedido atraviesa una cadena de guardias (middlewares) antes de llegar a la ruta. Por ejemplo, el login pasa por: control de bloqueo, validación de textos, búsqueda del usuario y comprobación de la contraseña. Solo si todos aprueban se entrega la sesión o el token.

### Estructura

```
01-servidor.js     Arranque y orden de los guardias
02-config/         Variables de entorno y límites de intentos
03-middlewares/    Guardias: sesiones, CSRF, validaciones, JWT, roles
04-rutas/          Registro, login, logout, perfiles y zona admin
05-datos/          Usuarios, ids y registro de fallos
06-utilidades/     Cifrado y descifrado
07-servicios/      Creación de tokens y manejo de fallos
08-vistas/         Páginas HTML
09-publico/        Estilos
docs/              Informe de revisión del código y conceptos
```

## Conclusión

Cada herramienta cubre una capa de protección: **bcrypt** protege las contraseñas, **express-session** y las cookies protegen la sesión, **JWT** ofrece una alternativa sin estado, **CSRF** y el **límite de intentos** frenan ataques conocidos, y los **roles** controlan quién puede hacer qué.

Limitación conocida: los usuarios y los intentos fallidos viven en memoria, así que se pierden al reiniciar y solo queda el administrador definido en `.env`. Un siguiente paso natural es guardarlos en una base de datos.

