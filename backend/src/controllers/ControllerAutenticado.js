const Controller = require("./Controller");

// Controller de rotas que exigem login: acrescenta a leitura do usuário logado.
class ControllerAutenticado extends Controller {
  constructor(authService) {
    super();
    this.authService = authService;
  }

  // Doador ou UsuarioOng dono do token enviado; lança 401 se não houver login.
  usuarioLogado(req) {
    return this.authService.usuarioAtual(req);
  }
}

module.exports = ControllerAutenticado;
