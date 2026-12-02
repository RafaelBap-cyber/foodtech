const ItemDoacao = require("./ItemDoacao");
const HttpError = require("../errors/HttpError");

// Doação de um doador para uma ONG, com um ou mais itens.
class Doacao {
  static MAX_DESCRICAO = 300;
  static MAX_ITENS = 20;

  // Mudanças de status que a ONG pode fazer. completed e cancelled são finais.
  static PROXIMOS_STATUS = {
    pending: ["accepted", "cancelled"],
    accepted: ["completed", "cancelled"],
  };

  // O status só muda pelo método mudarStatus(), que confere a regra acima.
  #status;

  constructor({
    id = null,
    donorId,
    donorName = "",
    ongId,
    ongName = "",
    ongProfileId = null,
    status = "pending",
    description = "",
    createdAt = null,
    updatedAt = null,
    itens = [],
  }) {
    this.id = id;
    this.donorId = donorId;
    this.donorName = donorName;
    this.ongId = ongId;
    this.ongName = ongName;
    this.ongProfileId = ongProfileId;
    this.#status = status;
    this.description = description || "";
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.itens = itens;
  }

  // Doação nova, vinda do formulário do doador (ainda não salva).
  static nova(doador, { ong_id, description, items }) {
    return new Doacao({
      donorId: doador.id,
      ongId: ong_id,
      description: typeof description === "string" ? description.trim() : "",
      itens: Array.isArray(items)
        ? items.map((item) => new ItemDoacao({
            foodTypeId: item.food_type_id,
            quantity: item.quantity,
            unit: item.unit,
          }))
        : [],
    });
  }

  static daLinha(row) {
    return new Doacao({
      id: row.id,
      donorId: row.donor_id,
      donorName: row.profiles ? row.profiles.name : "",
      ongId: row.ong_id,
      ongName: row.ongs ? row.ongs.name : "",
      ongProfileId: row.ongs ? row.ongs.profile_id : null,
      status: row.status,
      description: row.description,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      itens: (row.donation_items || []).map((item) => ItemDoacao.daLinha(item)),
    });
  }

  get status() {
    return this.#status;
  }

  // tiposValidos: Set com os ids da tabela food_types.
  validar(tiposValidos) {
    if (this.description.length > Doacao.MAX_DESCRICAO) {
      throw new HttpError(400, `Use no máximo ${Doacao.MAX_DESCRICAO} caracteres nas observações.`);
    }
    if (this.itens.length === 0) throw new HttpError(400, "Adicione pelo menos um item.");
    if (this.itens.length > Doacao.MAX_ITENS) {
      throw new HttpError(400, `Adicione no máximo ${Doacao.MAX_ITENS} itens.`);
    }
    this.itens.forEach((item) => item.validar(tiposValidos));
  }

  podeMudarPara(status) {
    return (Doacao.PROXIMOS_STATUS[this.#status] || []).includes(status);
  }

  mudarStatus(status) {
    if (!this.podeMudarPara(status)) {
      throw new HttpError(400, "Essa mudança de status não é permitida.");
    }
    this.#status = status;
    this.updatedAt = new Date().toISOString();
  }

  // Colunas da tabela donations (sem os itens, que vão em donation_items).
  paraLinha() {
    return {
      donor_id: this.donorId,
      ong_id: this.ongId,
      description: this.description || null,
    };
  }

  // Formato que o front-end já usa.
  toJSON() {
    return {
      id: this.id,
      donor_id: this.donorId,
      donor_name: this.donorName,
      ong_id: this.ongId,
      ong_name: this.ongName,
      ong_profile_id: this.ongProfileId,
      status: this.#status,
      description: this.description,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
      items: this.itens,
    };
  }
}

module.exports = Doacao;
