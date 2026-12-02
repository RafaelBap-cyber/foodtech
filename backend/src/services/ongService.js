const db = require("../config/supabase");
const Service = require("./Service");
const Ong = require("../models/Ong");
const Endereco = require("../models/Endereco");

// Usado só quando o Supabase não está configurado (sem backend/.env).
const mockOngs = [
  new Ong({
    id: 1,
    name: "ONG Mão Amiga",
    email: "contato@maoamiga.org",
    phone: "(15) 99999-0001",
    endereco: new Endereco({ street: "Rua das Flores", number: "100", city: "Sorocaba", state: "SP" }),
    latitude: -23.5015,
    longitude: -47.4526,
    description: "Distribui cestas básicas para famílias da região.",
    alimentosAceitos: ["Arroz", "Feijão", "Macarrão"],
  }),
  new Ong({
    id: 2,
    name: "Banco de Alimentos Esperança",
    email: "contato@esperanca.org",
    phone: "(15) 99999-0002",
    endereco: new Endereco({ street: "Av. Central", number: "250", city: "Sorocaba", state: "SP" }),
    latitude: -23.4969,
    longitude: -47.4451,
    description: "Recebe alimentos perecíveis e não perecíveis.",
    alimentosAceitos: ["Frutas", "Verduras", "Leite"],
  }),
];

class OngService extends Service {
  // Colunas da ONG + alimentos aceitos (ong_food_types -> food_types).
  static SELECT =
    "id,profile_id,name,description,phone,street,number,neighborhood,city,state,latitude,longitude," +
    "ong_food_types(food_types(name))";

  async listarOngs(alimento) {
    const ongs = this.bancoConfigurado
      ? (await this.db.rest(`ongs?select=${OngService.SELECT}&order=name`)).map((row) => Ong.daLinha(row))
      : mockOngs.slice();

    return alimento ? ongs.filter((ong) => ong.aceitaAlimento(alimento)) : ongs;
  }

  async buscarOngPorId(id) {
    if (!this.bancoConfigurado) return mockOngs.find((ong) => String(ong.id) === String(id));
    if (!this.ehUuid(id)) return undefined;

    const [row] = await this.db.rest(`ongs?select=${OngService.SELECT}&id=eq.${id}`);
    if (!row) return undefined;

    // O e-mail fica no Supabase Auth, não na tabela ongs.
    const user = await this.db.auth(`admin/users/${row.profile_id}`, { admin: true }).catch(() => null);
    return Ong.daLinha(row, user && user.email);
  }
}

module.exports = new OngService(db);
