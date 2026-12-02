const ControllerAutenticado = require("./ControllerAutenticado");
const authService = require("../services/authService");
const contactService = require("../services/contactService");

class ContactController extends ControllerAutenticado {
  constructor(authService, contactService) {
    super(authService);
    this.contactService = contactService;
  }

  async list(req, res) {
    const usuario = await this.usuarioLogado(req);
    const conversations = await this.contactService.listarConversas(usuario);
    this.responder(res, 200, { conversations });
  }

  async conversation(req, res) {
    const usuario = await this.usuarioLogado(req);
    const conversa = await this.contactService.buscarConversa(usuario, req.params.profileId);
    this.responder(res, 200, conversa);
  }

  async send(req, res) {
    const usuario = await this.usuarioLogado(req);
    const message = await this.contactService.enviar(usuario, req.body || {});
    this.responder(res, 201, { message });
  }
}

module.exports = new ContactController(authService, contactService);
