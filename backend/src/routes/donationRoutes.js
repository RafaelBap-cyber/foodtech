const donationController = require("../controllers/donationController");

module.exports = {
  basePath: "/api/donations",
  routes: [
    { method: "GET", path: "/", handler: donationController.acao("list"), description: "Doações do usuário logado" },
    { method: "GET", path: "/:id", handler: donationController.acao("get"), description: "Detalhe de uma doação" },
    { method: "POST", path: "/", handler: donationController.acao("create"), description: "Registro de doação (doador)" },
    { method: "PATCH", path: "/:id/status", handler: donationController.acao("updateStatus"), description: "Resposta da ONG" },
  ],
};
