const HttpError = require("../errors/HttpError");

// Mensagem trocada entre um doador e uma ONG.
class Mensagem {
  static MAX_TEXTO = 1000;

  constructor({ id = null, senderId, receiverId, donationId = null, content, createdAt = null }) {
    this.id = id;
    this.senderId = senderId;
    this.receiverId = receiverId;
    this.donationId = donationId;
    this.content = content;
    this.createdAt = createdAt;
  }

  static daLinha(row) {
    return new Mensagem({
      id: row.id,
      senderId: row.sender_id,
      receiverId: row.receiver_id,
      donationId: row.donation_id,
      content: row.content,
      createdAt: row.created_at,
    });
  }

  // Devolve o texto limpo, ou lança erro se estiver vazio ou longo demais.
  static validarTexto(content) {
    const texto = (content || "").trim();
    if (!texto) throw new HttpError(400, "Escreva uma mensagem.");
    if (texto.length > Mensagem.MAX_TEXTO) {
      throw new HttpError(400, `Use no máximo ${Mensagem.MAX_TEXTO} caracteres.`);
    }
    return texto;
  }

  enviadaPor(usuario) {
    return this.senderId === usuario.id;
  }

  // O outro participante da conversa, do ponto de vista de quem está logado.
  outroParticipante(usuario) {
    return this.enviadaPor(usuario) ? this.receiverId : this.senderId;
  }

  paraLinha() {
    return {
      sender_id: this.senderId,
      receiver_id: this.receiverId,
      donation_id: this.donationId,
      content: this.content,
    };
  }

  // Formato da API: "mine" depende de quem está vendo a conversa.
  paraUsuario(usuario) {
    return {
      id: this.id,
      content: this.content,
      donation_id: this.donationId,
      created_at: this.createdAt,
      mine: this.enviadaPor(usuario),
    };
  }
}

module.exports = Mensagem;
