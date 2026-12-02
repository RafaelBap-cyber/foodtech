const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Classe base dos services: guarda o acesso ao banco (recebido no construtor)
// e o que todos eles usam.
class Service {
  constructor(db) {
    this.db = db;
  }

  // false quando faltam as chaves do Supabase (sem backend/.env).
  get bancoConfigurado() {
    return this.db.isConfigured();
  }

  ehUuid(id) {
    return UUID.test(id || "");
  }
}

module.exports = Service;
