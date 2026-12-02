const db = require("../config/supabase");
const Service = require("./Service");
const FabricaUsuario = require("../models/FabricaUsuario");
const Mensagem = require("../models/Mensagem");
const HttpError = require("../errors/HttpError");

const MAX_MENSAGENS = 200;

// Filtro do PostgREST para as mensagens trocadas entre dois perfis.
const entre = (a, b) =>
  `or=(and(sender_id.eq.${a},receiver_id.eq.${b}),and(sender_id.eq.${b},receiver_id.eq.${a}))`;

class ContactService extends Service {
  // Busca os perfis e devolve um mapa id -> Doador/UsuarioOng.
  async buscarPerfis(ids) {
    if (!ids.length) return {};

    const lista = ids.join(",");
    const [perfis, ongs] = await Promise.all([
      this.db.rest(`profiles?select=id,name,user_type&id=in.(${lista})`),
      this.db.rest(`ongs?select=id,profile_id&profile_id=in.(${lista})`),
    ]);
    const ongPorPerfil = Object.fromEntries(ongs.map((ong) => [ong.profile_id, ong.id]));

    return Object.fromEntries(perfis.map((perfil) => [perfil.id, FabricaUsuario.criar({
      id: perfil.id,
      name: perfil.name,
      userType: perfil.user_type,
      ongId: ongPorPerfil[perfil.id] || null,
    })]));
  }

  async buscarContato(usuario, outroId) {
    if (!this.ehUuid(outroId)) throw new HttpError(404, "Contato não encontrado.");
    if (outroId === usuario.id) throw new HttpError(400, "Não é possível conversar consigo mesmo.");

    const contato = (await this.buscarPerfis([outroId]))[outroId];
    if (!contato) throw new HttpError(404, "Contato não encontrado.");

    // Cada tipo de usuário sabe com quem pode conversar (Doador/UsuarioOng).
    if (!usuario.podeConversarCom(contato)) throw new HttpError(403, usuario.motivoConversaNegada);

    return contato;
  }

  // Lista de conversas: uma por contato, com a última mensagem.
  async listarConversas(usuario) {
    const rows = await this.db.rest(
      `messages?select=sender_id,receiver_id,content,created_at` +
        `&or=(sender_id.eq.${usuario.id},receiver_id.eq.${usuario.id})&order=created_at.desc&limit=500`
    );

    const ultimas = new Map();
    rows.map((row) => Mensagem.daLinha(row)).forEach((mensagem) => {
      const outro = mensagem.outroParticipante(usuario);
      if (!ultimas.has(outro)) ultimas.set(outro, mensagem);
    });

    const perfis = await this.buscarPerfis([...ultimas.keys()]);
    return [...ultimas.entries()]
      .filter(([outro]) => perfis[outro])
      .map(([outro, mensagem]) => ({
        ...perfis[outro].comoContato(),
        lastMessage: mensagem.content,
        lastAt: mensagem.createdAt,
        lastFromMe: mensagem.enviadaPor(usuario),
      }));
  }

  async buscarConversa(usuario, outroId) {
    const contato = await this.buscarContato(usuario, outroId);
    const rows = await this.db.rest(
      `messages?select=id,sender_id,content,donation_id,created_at&${entre(usuario.id, contato.id)}` +
        `&order=created_at.desc&limit=${MAX_MENSAGENS}`
    );

    return {
      with: contato.comoContato(),
      messages: rows.reverse().map((row) => Mensagem.daLinha(row).paraUsuario(usuario)),
    };
  }

  async enviar(usuario, { receiver_id, content, donation_id }) {
    const texto = Mensagem.validarTexto(content);

    const contato = await this.buscarContato(usuario, receiver_id);
    // Cada subclasse sabe qual dos dois é o doador e qual é a ONG.
    const { doador, ong } = usuario.participantesDaConversa(contato);
    if (!ong.ongId) throw new HttpError(400, "Esta ONG ainda não tem cadastro completo.");

    // Quem não pode iniciar conversa (a ONG) só escreve para quem já falou com ela ou doou para ela.
    if (!usuario.podeIniciarConversa()) {
      const [conversa, doacao] = await Promise.all([
        this.db.rest(`messages?select=id&${entre(usuario.id, contato.id)}&limit=1`),
        this.db.rest(`donations?select=id&donor_id=eq.${doador.id}&ong_id=eq.${ong.ongId}&limit=1`),
      ]);
      if (!conversa.length && !doacao.length) {
        throw new HttpError(403, "A ONG só pode escrever para doadores que já entraram em contato ou doaram.");
      }
    }

    if (donation_id) {
      const [doacao] = this.ehUuid(donation_id)
        ? await this.db.rest(
            `donations?select=id&id=eq.${donation_id}&donor_id=eq.${doador.id}&ong_id=eq.${ong.ongId}`
          )
        : [];
      if (!doacao) throw new HttpError(400, "Esta doação não é entre vocês dois.");
    }

    const mensagem = new Mensagem({
      senderId: usuario.id,
      receiverId: contato.id,
      donationId: donation_id || null,
      content: texto,
    });

    const [row] = await this.db.rest("messages", {
      method: "POST",
      prefer: "return=representation",
      body: mensagem.paraLinha(),
    });

    return Mensagem.daLinha(row).paraUsuario(usuario);
  }
}

module.exports = new ContactService(db);
