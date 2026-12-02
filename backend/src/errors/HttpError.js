// Erro com status HTTP e mensagem que pode ser mostrada ao usuário.
// Herda de Error, então continua funcionando com throw/try/catch normalmente.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.expose = true;
  }
}

module.exports = HttpError;
