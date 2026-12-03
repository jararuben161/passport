// SERVIDOR: carga los datos secretos del archivo .env
// QUÉ HACE: lee el archivo .env y avisa si falta algún dato obligatorio

// 1. Traemos path para ubicar el archivo .env
const path = require("path");

// 2. Armamos la dirección del archivo .env (está en la carpeta principal)
const direccionEnv = path.join(__dirname, "..", ".env"); ///dirname es una forma de llamar a la carpeta que uno busca, luego los dos puntos es subir una carpeta 

// 3. tareamos los datos del env 
process.loadEnvFile(direccionEnv); ///process un archivo de node yusas su herramienta pra ver la direccion de env 

// 4. Lista de datos que no pueden faltar
const datosNecesarios = [
  "SESSION_SECRET",
  "JWT_SECRET",
  "CLAVE_CIFRADO",
  "ADMIN_CORREO",
  "ADMIN_CONTRASENA",
];

// 5. Revisamos uno por uno
for (let i = 0; i < datosNecesarios.length; i++) {
  const nombre = datosNecesarios[i];

  if (!process.env[nombre]) {
    console.log("Falta en el archivo .env: " + nombre);
    process.exit(1);
  }
}
