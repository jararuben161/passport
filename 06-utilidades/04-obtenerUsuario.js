// SERVIDOR: averigua quién hace el pedido
// QUÉ HACE: busca al usuario primero en el JWT y después en la sesión con cookie

// 1. Función que averigua quién es el usuario del pedido
function obtenerUsuario(req) {
  // 1.1 Si el JWT ya dejó al usuario en el pedido, usamos ese
  if (req.usuario) {
    return req.usuario;
  }

  // 1.2 Si no, miramos si hay un usuario guardado en la sesión (cookie)
  if (req.session && req.session.usuario) {
    return req.session.usuario;
  }

  // 1.3 Si no hay ninguno, devolvemos nada
  return null;
}

// 2. Ponemos la función en una caja con etiqueta
module.exports = obtenerUsuario;
