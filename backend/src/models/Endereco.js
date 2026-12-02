const HttpError = require("../errors/HttpError");

// Endereço de uma ONG. A Ong é composta por um Endereco.
class Endereco {
  constructor({ street, number, neighborhood = null, city, state, zipCode = null }) {
    this.street = street || "";
    this.number = number == null ? "" : String(number);
    this.neighborhood = neighborhood || null;
    this.city = city || "";
    this.state = state || "";
    this.zipCode = zipCode || null;
  }

  // Cria a partir do formulário de cadastro, já validando e limpando os campos.
  static doFormulario(dados) {
    if (!dados) throw new HttpError(400, "Informe os dados da ONG.");
    if (!dados.street || !dados.number || !dados.city) {
      throw new HttpError(400, "Informe rua, número e cidade da ONG.");
    }
    if (!/^[A-Za-z]{2}$/.test(dados.state || "")) {
      throw new HttpError(400, "Informe a UF com 2 letras, como SP.");
    }

    return new Endereco({
      street: dados.street.trim(),
      number: String(dados.number).trim(),
      neighborhood: (dados.neighborhood || "").trim() || null,
      city: dados.city.trim(),
      state: dados.state.trim().toUpperCase(),
      zipCode: (dados.zipCode || "").trim() || null,
    });
  }

  static daLinha(row) {
    return new Endereco({
      street: row.street,
      number: row.number,
      neighborhood: row.neighborhood,
      city: row.city,
      state: row.state,
      zipCode: row.zip_code,
    });
  }

  // "Sorocaba - SP"
  get cidadeUf() {
    return [this.city, this.state].filter(Boolean).join(" - ");
  }

  // "Rua das Flores, 100, Centro, Sorocaba - SP"
  get completo() {
    const rua = [this.street, this.number].filter(Boolean).join(", ");
    return [rua, this.neighborhood, this.cidadeUf].filter(Boolean).join(", ");
  }

  // Colunas da tabela ongs.
  paraLinha() {
    return {
      street: this.street,
      number: this.number,
      neighborhood: this.neighborhood,
      city: this.city,
      state: this.state,
      zip_code: this.zipCode,
    };
  }

  // Converte o endereço em coordenadas (OpenStreetMap) para a ONG aparecer no mapa.
  // Se o serviço não responder, devolve {} e a ONG fica sem coordenadas.
  async geocodificar() {
    const q = [`${this.street}, ${this.number}`, this.neighborhood, this.city, this.state, "Brasil"]
      .filter(Boolean)
      .join(", ");
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
        { headers: { "User-Agent": "FoodTech (projeto academico)" }, signal: AbortSignal.timeout(5000) }
      );
      const [lugar] = await response.json();
      return lugar ? { latitude: Number(lugar.lat), longitude: Number(lugar.lon) } : {};
    } catch {
      return {};
    }
  }
}

module.exports = Endereco;
