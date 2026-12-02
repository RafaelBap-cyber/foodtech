const db = require("../config/supabase");
const Service = require("./Service");
const Usuario = require("../models/Usuario");
const FabricaUsuario = require("../models/FabricaUsuario");
const Endereco = require("../models/Endereco");
const HttpError = require("../errors/HttpError");

class AuthService extends Service {
  exigirSupabase() {
    if (!this.bancoConfigurado) {
      throw new HttpError(503, "O login ainda não está configurado neste servidor (faltam as chaves do Supabase).");
    }
  }

  // Monta o Doador ou UsuarioOng a partir do usuário do Supabase Auth.
  async montarUsuario(authUser) {
    const [perfil] = await this.db.rest(`profiles?select=id,name,phone,user_type&id=eq.${authUser.id}`);
    if (!perfil) throw new HttpError(403, "Esta conta não tem perfil no FoodTech.");

    let ongId = null;
    if (perfil.user_type === "ong") {
      const [ong] = await this.db.rest(`ongs?select=id&profile_id=eq.${perfil.id}`);
      ongId = ong ? ong.id : null;
    }

    return FabricaUsuario.criar({
      id: perfil.id,
      name: perfil.name,
      email: authUser.email,
      phone: perfil.phone,
      userType: perfil.user_type,
      ongId,
    });
  }

  async login({ email, password }) {
    this.exigirSupabase();
    if (!email || !password) throw new HttpError(400, "Informe e-mail e senha.");

    let sessao;
    try {
      sessao = await this.db.auth("token?grant_type=password", {
        method: "POST",
        body: { email: email.trim(), password },
      });
    } catch (error) {
      if (error.status === 400) throw new HttpError(401, "E-mail ou senha inválidos.");
      throw error;
    }

    return { token: sessao.access_token, user: await this.montarUsuario(sessao.user) };
  }

  async cadastrar(dados) {
    this.exigirSupabase();
    const userType = dados.userType === "ong" ? "ong" : "donor";

    const name = Usuario.validarNome(dados.name);
    const email = Usuario.validarEmail(dados.email);
    const phone = Usuario.validarTelefone(dados.phone);
    Usuario.validarSenha(dados.password);
    const endereco = userType === "ong" ? Endereco.doFormulario(dados.ong) : null;

    let authUser;
    try {
      authUser = await this.db.auth("admin/users", {
        method: "POST",
        admin: true,
        body: { email, password: dados.password, email_confirm: true, user_metadata: { name } },
      });
    } catch (error) {
      if (error.status === 422) throw new HttpError(409, "Já existe uma conta com este e-mail.");
      throw error;
    }

    try {
      await this.db.rest("profiles", {
        method: "POST",
        body: { id: authUser.id, name, phone, user_type: userType },
      });

      if (endereco) await this.cadastrarOng(authUser.id, { name, phone, endereco, ong: dados.ong });
    } catch (error) {
      // Desfaz a conta criada; perfil e ONG somem junto (ON DELETE CASCADE).
      await this.db.auth(`admin/users/${authUser.id}`, { method: "DELETE", admin: true }).catch(() => {});
      throw error;
    }

    return this.login({ email: dados.email, password: dados.password });
  }

  async cadastrarOng(profileId, { name, phone, endereco, ong }) {
    const [registro] = await this.db.rest("ongs", {
      method: "POST",
      prefer: "return=representation",
      body: {
        profile_id: profileId,
        name,
        description: (ong.description || "").trim() || null,
        phone,
        ...endereco.paraLinha(),
        ...(await endereco.geocodificar()),
      },
    });

    const alimentos = Array.isArray(ong.foodTypeIds) ? ong.foodTypeIds : [];
    if (alimentos.length) {
      await this.db.rest("ong_food_types", {
        method: "POST",
        body: alimentos.map((id) => ({ ong_id: registro.id, food_type_id: id })),
      });
    }
  }

  // Lê o token do cabeçalho Authorization e devolve o usuário logado.
  async usuarioAtual(req) {
    this.exigirSupabase();
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) throw new HttpError(401, "Faça login para continuar.");

    let authUser;
    try {
      authUser = await this.db.auth("user", { token });
    } catch {
      throw new HttpError(401, "Sua sessão expirou. Entre novamente.");
    }

    return this.montarUsuario(authUser);
  }

  async atualizarDados(usuario, dados) {
    usuario.atualizarDados(dados);

    await this.db.rest(`profiles?id=eq.${usuario.id}`, {
      method: "PATCH",
      body: { name: usuario.name, phone: usuario.phone, updated_at: new Date().toISOString() },
    });

    return usuario;
  }

  async trocarSenha(usuario, { currentPassword, newPassword }) {
    Usuario.validarSenha(newPassword, "A nova senha precisa ter pelo menos 6 caracteres.");

    // Confere a senha atual tentando entrar com ela.
    await this.login({ email: usuario.email, password: currentPassword || "" }).catch((error) => {
      if (error.status === 401) throw new HttpError(400, "A senha atual está incorreta.");
      throw error;
    });

    await this.db.auth(`admin/users/${usuario.id}`, {
      method: "PUT",
      admin: true,
      body: { password: newPassword },
    });
  }
}

module.exports = new AuthService(db);
