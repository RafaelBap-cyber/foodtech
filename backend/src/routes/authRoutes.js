const authController = require("../controllers/authController");

module.exports = {
  basePath: "/api/auth",
  routes: [
    { method: "POST", path: "/register", handler: authController.acao("register"), description: "Cadastro de doador ou ONG" },
    { method: "POST", path: "/login", handler: authController.acao("login"), description: "Login" },
    { method: "GET", path: "/me", handler: authController.acao("me"), description: "Dados do usuário logado" },
    { method: "PUT", path: "/me", handler: authController.acao("updateMe"), description: "Atualiza nome e telefone" },
    { method: "PUT", path: "/password", handler: authController.acao("changePassword"), description: "Troca de senha" },
  ],
};
