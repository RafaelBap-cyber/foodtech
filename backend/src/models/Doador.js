const Usuario = require("./Usuario");

// Pessoa que doa alimentos para as ONGs.
class Doador extends Usuario {
  get profile() {
    return "donor";
  }

  // O doador vê as doações que fez.
  filtroDoacoes() {
    return `donor_id=eq.${this.id}`;
  }

  podeConversarCom(outro) {
    return outro.profile === "ong";
  }

  get motivoConversaNegada() {
    return "Doadores só conversam com ONGs.";
  }

  participantesDaConversa(contato) {
    return { doador: this, ong: contato };
  }

  podeRegistrarDoacao() {
    return true;
  }
}

module.exports = Doador;
