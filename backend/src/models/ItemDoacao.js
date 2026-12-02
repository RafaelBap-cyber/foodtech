const HttpError = require("../errors/HttpError");

// Um alimento dentro de uma doação. A Doacao é composta por vários ItemDoacao.
class ItemDoacao {
  static UNIDADES = ["kg", "g", "l", "un", "porcoes"];
  static QUANTIDADE_MAXIMA = 99999999.99;

  constructor({ id = null, foodTypeId, foodTypeName = "", quantity, unit }) {
    this.id = id;
    this.foodTypeId = foodTypeId;
    this.foodTypeName = foodTypeName;
    this.quantity = Number(quantity);
    this.unit = unit;
  }

  static daLinha(row) {
    return new ItemDoacao({
      id: row.id,
      foodTypeId: row.food_type_id,
      foodTypeName: row.food_types ? row.food_types.name : "",
      quantity: row.quantity,
      unit: row.unit,
    });
  }

  // tiposValidos: Set com os ids da tabela food_types.
  validar(tiposValidos) {
    if (!tiposValidos.has(this.foodTypeId)) {
      throw new HttpError(400, "Escolha o tipo de alimento de cada item.");
    }
    if (!Number.isFinite(this.quantity) || this.quantity <= 0 || this.quantity > ItemDoacao.QUANTIDADE_MAXIMA) {
      throw new HttpError(400, "Informe uma quantidade válida em cada item.");
    }
    if (!ItemDoacao.UNIDADES.includes(this.unit)) {
      throw new HttpError(400, "Escolha a unidade de cada item.");
    }
  }

  // Colunas da tabela donation_items (quantidade com 2 casas, como no banco).
  paraLinha(donationId) {
    return {
      donation_id: donationId,
      food_type_id: this.foodTypeId,
      quantity: Math.round(this.quantity * 100) / 100,
      unit: this.unit,
    };
  }

  toJSON() {
    return {
      id: this.id,
      food_type_id: this.foodTypeId,
      food_type_name: this.foodTypeName,
      quantity: this.quantity,
      unit: this.unit,
    };
  }
}

module.exports = ItemDoacao;
