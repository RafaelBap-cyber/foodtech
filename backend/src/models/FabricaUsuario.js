const Doador = require("./Doador");
const UsuarioOng = require("./UsuarioOng");

// Factory: decide qual subclasse de Usuario criar a partir do tipo gravado no
// banco (profiles.user_type). Quem chama recebe sempre um Usuario e não precisa
// saber qual classe concreta foi usada.
class FabricaUsuario {
  static criar({ id, name, email, phone, userType, ongId }) {
    if (userType === "ong") return new UsuarioOng({ id, name, email, phone, ongId });
    return new Doador({ id, name, email, phone });
  }
}

module.exports = FabricaUsuario;
