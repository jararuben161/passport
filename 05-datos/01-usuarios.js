// SERVIDOR: la lista de usuarios
// QUÉ HACE: guarda a todos los usuarios, empezando por el administrador

// 1. Traemos bcrypt para guardar contraseñas en la caja fuerte (hash)
const bcrypt = require("bcryptjs");

// 2. Convertimos la contraseña del administrador en hash
const hashAdmin = bcrypt.hashSync(process.env.ADMIN_CONTRASENA, 10);

// 3. La lista empieza con un solo usuario: el administrador
const usuarios = [
  {
    id: 1,
    correo: process.env.ADMIN_CORREO,
    contrasenaHash: hashAdmin,
    rol: "administrador",
  },
];

// 4. Ponemos la lista en una caja con etiqueta
module.exports = usuarios;
