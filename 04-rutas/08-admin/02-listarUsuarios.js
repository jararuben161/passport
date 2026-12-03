// SERVIDOR: ruta de administrador para ver usuarios
// QUÉ HACE: devuelve la lista de usuarios sin mostrar los hashes

// 1. Traemos la lista de usuarios
const usuarios = require("../../05-datos/01-usuarios");

// 2. Función que arma la lista
function listarUsuarios(req, res) {
  const lista = [];

  for (let i = 0; i < usuarios.length; i++) {
    const u = usuarios[i];

    lista.push({
      id: u.id,
      correo: u.correo,
      rol: u.rol,
    });
  }

  res.json(lista);
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = listarUsuarios;
