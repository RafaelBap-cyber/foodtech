const ControllerAutenticado = require("./ControllerAutenticado");
const authService = require("../services/authService");

class AuthController extends ControllerAutenticado {
  async login(req, res) {
    const sessao = await this.authService.login(req.body || {});
    this.responder(res, 200, sessao);
  }

  async register(req, res) {
    const sessao = await this.authService.cadastrar(req.body || {});
    this.responder(res, 201, sessao);
  }

  async me(req, res) {
    const user = await this.usuarioLogado(req);
    this.responder(res, 200, { user });
  }

  async updateMe(req, res) {
    const usuario = await this.usuarioLogado(req);
    const user = await this.authService.atualizarDados(usuario, req.body || {});
    this.responder(res, 200, { user });
  }

  async changePassword(req, res) {
    const usuario = await this.usuarioLogado(req);
    await this.authService.trocarSenha(usuario, req.body || {});
    this.responder(res, 200, { message: "Senha alterada com sucesso." });
  }
}

module.exports = new AuthController(authService);
