const db = require("../config/supabase");
const Service = require("./Service");

// Mesmos tipos do seed do supabase/schema.sql; usados sem Supabase configurado.
const mockFoodTypes = [
  "Arroz", "Feijão", "Macarrão", "Leite", "Óleo", "Farinha", "Açúcar",
  "Frutas", "Verduras", "Legumes", "Carnes", "Enlatados", "Outros",
].map((name, index) => ({ id: `ft-${index + 1}`, name }));

class FoodTypeService extends Service {
  async listarTipos() {
    if (!this.bancoConfigurado) return mockFoodTypes.slice();
    return this.db.rest("food_types?select=id,name&order=name");
  }

  // Set com os ids válidos, usado para conferir os itens de uma doação.
  async idsValidos() {
    const tipos = await this.db.rest("food_types?select=id");
    return new Set(tipos.map((tipo) => tipo.id));
  }
}

module.exports = new FoodTypeService(db);
