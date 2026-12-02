const { sendJson, handle } = require("../middleware");

// Classe base dos controllers: recebe a requisição, chama o service e responde.
class Controller {
  // Entrega um método do controller pronto para a tabela de rotas: com o
  // "this" certo e com qualquer erro convertido em resposta JSON.
  acao(nomeDoMetodo) {
    if (typeof this[nomeDoMetodo] !== "function") {
      throw new Error(`${this.constructor.name} não tem o método ${nomeDoMetodo}().`);
    }
    return handle((req, res) => this[nomeDoMetodo](req, res));
  }

  responder(res, status, dados) {
    sendJson(res, status, { ok: true, ...dados });
  }
}

module.exports = Controller;
