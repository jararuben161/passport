// SERVIDOR: ruta de administrador para eliminar usuarios
// QUÉ HACE: borra de la lista al usuario con el id que viene en la dirección

// 1. Traemos la lista de usuarios
const usuarios = require("../../05-datos/01-usuarios");

// 2. Función que elimina un usuario
function eliminarUsuario(req, res) {
  // 2.1 Sacamos el id de la dirección y lo pasamos a número
  const id = Number(req.params.id);

  // 2.2 El administrador no se puede borrar a sí mismo
  if (id === req.usuario.id) {
    return res.status(400).send("No podés borrarte a vos mismo");
  }

  // 2.3 Buscamos en qué posición de la lista está
  const posicion = usuarios.findIndex(function (u) {
    return u.id === id;
  });

  // 2.4 Si no existe, avisamos
  if (posicion === -1) {
    return res.status(404).send("Usuario no encontrado");
  }

  // 2.5 Lo sacamos de la lista
  usuarios.splice(posicion, 1);

  res.send("Usuario eliminado");
}

// 3. Ponemos la función en una caja con etiqueta
module.exports = eliminarUsuario;
