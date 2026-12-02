const ControllerAutenticado = require("./ControllerAutenticado");
const authService = require("../services/authService");
const donationService = require("../services/donationService");

class DonationController extends ControllerAutenticado {
  constructor(authService, donationService) {
    super(authService);
    this.donationService = donationService;
  }

  async list(req, res) {
    const usuario = await this.usuarioLogado(req);
    const donations = await this.donationService.listar(usuario);
    this.responder(res, 200, { donations });
  }

  async get(req, res) {
    const usuario = await this.usuarioLogado(req);
    const donation = await this.donationService.buscar(usuario, req.params.id);
    this.responder(res, 200, { donation });
  }

  async create(req, res) {
    const usuario = await this.usuarioLogado(req);
    const donation = await this.donationService.criar(usuario, req.body || {});
    this.responder(res, 201, { donation });
  }

  async updateStatus(req, res) {
    const usuario = await this.usuarioLogado(req);
    const donation = await this.donationService.mudarStatus(usuario, req.params.id, (req.body || {}).status);
    this.responder(res, 200, { donation });
  }
}

module.exports = new DonationController(authService, donationService);
