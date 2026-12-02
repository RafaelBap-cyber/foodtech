const HttpError = require("../errors/HttpError");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Classe abstrata: todo usuário do FoodTech é um Doador ou uma ONG.
// As subclasses definem o tipo de perfil e as regras que mudam entre os dois.
// Para criar a subclasse certa a partir do banco, use FabricaUsuario.criar().
class Usuario {
  #name;
  #phone;

  constructor({ id, name, email = "", phone = "" }) {
    if (new.target === Usuario) {
      throw new TypeError("Usuario é abstrata: use Doador ou UsuarioOng.");
    }
    this.id = id;
    this.email = email;
    this.#name = name;
    this.#phone = phone || "";
  }

  // ---------- Validações compartilhadas ----------

  static validarNome(name) {
    if (!name || name.trim().length < 3) throw new HttpError(400, "Informe o nome completo.");
    return name.trim();
  }

  static validarEmail(email) {
    if (!email || !EMAIL.test(email.trim())) throw new HttpError(400, "Informe um e-mail válido.");
    return email.trim();
  }

  static validarTelefone(phone) {
    const digitos = (phone || "").replace(/\D/g, "");
    if (digitos.length < 10 || digitos.length > 11) throw new HttpError(400, "Informe um telefone com DDD.");
    return phone.trim();
  }

  static validarSenha(password, mensagem = "A senha precisa ter pelo menos 6 caracteres.") {
    if (!password || password.length < 6) throw new HttpError(400, mensagem);
    return password;
  }

  // ---------- Encapsulamento ----------

  get name() {
    return this.#name;
  }

  get phone() {
    return this.#phone;
  }

  // Nome e telefone só mudam por aqui, sempre validados.
  atualizarDados({ name, phone }) {
    this.#name = Usuario.validarNome(name);
    this.#phone = Usuario.validarTelefone(phone);
  }

  // ---------- Métodos que as subclasses precisam implementar ----------

  // "donor" ou "ong", igual à coluna profiles.user_type.
  get profile() {
    throw new Error("Subclasse deve implementar profile.");
  }

  get ongId() {
    return null;
  }

  // Filtro do PostgREST para as doações que este usuário pode ver.
  filtroDoacoes() {
    throw new Error("Subclasse deve implementar filtroDoacoes().");
  }

  // As conversas são sempre entre um doador e uma ONG.
  podeConversarCom(outro) {
    throw new Error("Subclasse deve implementar podeConversarCom().");
  }

  get motivoConversaNegada() {
    return "Não é possível conversar com este contato.";
  }

  // Numa conversa entre este usuário e o contato, quem é o doador e quem é a ONG.
  participantesDaConversa(contato) {
    throw new Error("Subclasse deve implementar participantesDaConversa().");
  }

  // Se pode mandar a primeira mensagem para alguém com quem nunca falou.
  podeIniciarConversa() {
    return true;
  }

  podeRegistrarDoacao() {
    return false;
  }

  podeResponderDoacao() {
    return false;
  }

  // ---------- Saída para a API ----------

  // Dados resumidos, usados na lista de conversas.
  comoContato() {
    return { id: this.id, name: this.name, profile: this.profile, ongId: this.ongId };
  }

  // Chamado pelo JSON.stringify: formato que o front-end já usa.
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      profile: this.profile,
      ongId: this.ongId,
    };
  }
}

module.exports = Usuario;
