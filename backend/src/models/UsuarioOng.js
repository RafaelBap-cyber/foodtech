const Usuario = require("./Usuario");
const HttpError = require("../errors/HttpError");

// Conta de login de uma ONG. Os dados da organização (endereço, alimentos
// aceitos) ficam na classe Ong; aqui guardamos só o id dela.
class UsuarioOng extends Usuario {
  #ongId;

  constructor({ ongId = null, ...dados }) {
    super(dados);
    this.#ongId = ongId;
  }

  get profile() {
    return "ong";
  }

  get ongId() {
    return this.#ongId;
  }

  // A ONG vê as doações que recebeu.
  filtroDoacoes() {
    if (!this.#ongId) throw new HttpError(403, "Sua conta de ONG não tem uma organização cadastrada.");
    return `ong_id=eq.${this.#ongId}`;
  }

  podeConversarCom(outro) {
    return outro.profile === "donor";
  }

  get motivoConversaNegada() {
    return "ONGs só conversam com doadores.";
  }

  participantesDaConversa(contato) {
    return { doador: contato, ong: this };
  }

  // A ONG só escreve para quem já falou com ela ou doou para ela.
  podeIniciarConversa() {
    return false;
  }

  podeResponderDoacao() {
    return true;
  }
}

module.exports = UsuarioOng;
