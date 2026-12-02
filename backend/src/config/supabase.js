const { supabase } = require("./index");

// Só o back-end fala com o Supabase. A chave de serviço ignora o RLS,
// então nunca deve ser enviada para o navegador.
class SupabaseClient {
  #url;
  #anonKey;
  #serviceKey;

  constructor({ url, anonKey, serviceKey }) {
    this.#url = url;
    this.#anonKey = anonKey;
    this.#serviceKey = serviceKey;
  }

  isConfigured() {
    return Boolean(this.#url && this.#anonKey && this.#serviceKey);
  }

  // Tabelas (PostgREST). Ex.: rest("ongs?select=*&order=name")
  rest(path, { method = "GET", body, prefer } = {}) {
    const headers = {
      apikey: this.#serviceKey,
      Authorization: `Bearer ${this.#serviceKey}`,
      "Content-Type": "application/json",
    };
    if (prefer) headers.Prefer = prefer;

    return this.#call(`${this.#url}/rest/v1/${path}`, { method, headers, body });
  }

  // Supabase Auth. admin: usa a chave de serviço; token: age como o usuário logado.
  auth(path, { method = "GET", body, token, admin = false } = {}) {
    const key = admin ? this.#serviceKey : this.#anonKey;
    const headers = { apikey: key, "Content-Type": "application/json" };
    if (token || admin) headers.Authorization = `Bearer ${token || key}`;

    return this.#call(`${this.#url}/auth/v1/${path}`, { method, headers, body });
  }

  async #call(url, { method, headers, body }) {
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();

    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }

    if (!response.ok) {
      const error = new Error(
        (data && (data.msg || data.message || data.error_description || data.error)) ||
          "Erro ao falar com o banco de dados."
      );
      error.status = response.status;
      error.code = data && (data.code || data.error_code);
      throw error;
    }

    return data;
  }
}

// Uma única instância compartilhada por todo o back-end.
module.exports = new SupabaseClient(supabase);
