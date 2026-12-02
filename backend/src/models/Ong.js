const Endereco = require("./Endereco");

// Organização que recebe doações (tabela ongs).
class Ong {
  constructor({
    id,
    profileId = null,
    name,
    description = "",
    phone = "",
    email = "",
    endereco,
    latitude = null,
    longitude = null,
    alimentosAceitos = [],
  }) {
    this.id = id;
    this.profileId = profileId;
    this.name = name;
    this.description = description || "";
    this.phone = phone || "";
    this.email = email || "";
    this.endereco = endereco instanceof Endereco ? endereco : new Endereco(endereco || {});
    this.latitude = latitude;
    this.longitude = longitude;
    this.alimentosAceitos = alimentosAceitos;
  }

  // Monta a ONG a partir da linha do banco (com ong_food_types -> food_types).
  static daLinha(row, email = "") {
    return new Ong({
      id: row.id,
      profileId: row.profile_id,
      name: row.name,
      description: row.description,
      phone: row.phone,
      email,
      endereco: Endereco.daLinha(row),
      latitude: row.latitude,
      longitude: row.longitude,
      alimentosAceitos: (row.ong_food_types || [])
        .map((item) => item.food_types && item.food_types.name)
        .filter(Boolean),
    });
  }

  aceitaAlimento(nome) {
    const termo = nome.toLowerCase();
    return this.alimentosAceitos.some((item) => item.toLowerCase() === termo);
  }

  // Formato que o front-end já usa (campos em português).
  toJSON() {
    return {
      id: this.id,
      profileId: this.profileId,
      nome: this.name,
      email: this.email,
      telefone: this.phone,
      endereco: this.endereco.completo,
      cidade: this.endereco.cidadeUf,
      latitude: this.latitude,
      longitude: this.longitude,
      descricao: this.description,
      alimentosAceitos: this.alimentosAceitos,
    };
  }
}

module.exports = Ong;
