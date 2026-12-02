const Controller = require("./Controller");
const ongService = require("../services/ongService");
const HttpError = require("../errors/HttpError");

// Rotas públicas: não precisam de login, então herda direto de Controller.
class OngController extends Controller {
  constructor(ongService) {
    super();
    this.ongService = ongService;
  }

  async listar(req, res) {
    const ongs = await this.ongService.listarOngs(req.query.alimento);
    this.responder(res, 200, { ongs });
  }

  async buscar(req, res) {
    const ong = await this.ongService.buscarOngPorId(req.params.id);
    if (!ong) throw new HttpError(404, "ONG não encontrada");
    this.responder(res, 200, { ong });
  }
}

module.exports = new OngController(ongService);
