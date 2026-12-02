const db = require("../config/supabase");
const Service = require("./Service");
const Doacao = require("../models/Doacao");
const foodTypeService = require("./foodTypeService");
const HttpError = require("../errors/HttpError");

class DonationService extends Service {
  static SELECT =
    "id,donor_id,ong_id,status,description,created_at,updated_at," +
    "ongs(name,profile_id),profiles(name),donation_items(id,food_type_id,quantity,unit,food_types(name))";

  // Doador vê as doações que fez; ONG vê as que recebeu (usuario.filtroDoacoes()).
  async listar(usuario) {
    const rows = await this.db.rest(
      `donations?select=${DonationService.SELECT}&${usuario.filtroDoacoes()}&order=created_at.desc`
    );
    return rows.map((row) => Doacao.daLinha(row));
  }

  async buscar(usuario, id) {
    if (!this.ehUuid(id)) throw new HttpError(404, "Doação não encontrada.");
    const [row] = await this.db.rest(
      `donations?select=${DonationService.SELECT}&id=eq.${id}&${usuario.filtroDoacoes()}`
    );
    if (!row) throw new HttpError(404, "Doação não encontrada.");
    return Doacao.daLinha(row);
  }

  async criar(usuario, dados) {
    if (!usuario.podeRegistrarDoacao()) throw new HttpError(403, "Só doadores podem registrar doações.");

    const ongId = dados.ong_id;
    if (!this.ehUuid(ongId)) throw new HttpError(400, "Escolha a ONG que vai receber a doação.");
    const [ong] = await this.db.rest(`ongs?select=id&id=eq.${ongId}`);
    if (!ong) throw new HttpError(400, "A ONG escolhida não existe.");

    const doacao = Doacao.nova(usuario, dados);
    doacao.validar(await foodTypeService.idsValidos());

    const [registro] = await this.db.rest("donations", {
      method: "POST",
      prefer: "return=representation",
      body: doacao.paraLinha(),
    });

    try {
      await this.db.rest("donation_items", {
        method: "POST",
        body: doacao.itens.map((item) => item.paraLinha(registro.id)),
      });
    } catch (error) {
      // Sem itens a doação não faz sentido: desfaz.
      await this.db.rest(`donations?id=eq.${registro.id}`, { method: "DELETE" }).catch(() => {});
      throw error;
    }

    return this.buscar(usuario, registro.id);
  }

  async mudarStatus(usuario, id, status) {
    if (!usuario.podeResponderDoacao()) throw new HttpError(403, "Só a ONG pode responder a uma doação.");

    const doacao = await this.buscar(usuario, id);
    doacao.mudarStatus(status);

    await this.db.rest(`donations?id=eq.${doacao.id}`, {
      method: "PATCH",
      body: { status: doacao.status, updated_at: doacao.updatedAt },
    });

    return this.buscar(usuario, id);
  }
}

module.exports = new DonationService(db);
