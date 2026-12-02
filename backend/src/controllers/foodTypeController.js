const Controller = require("./Controller");
const foodTypeService = require("../services/foodTypeService");

// Rota pública: não precisa de login, então herda direto de Controller.
class FoodTypeController extends Controller {
  constructor(foodTypeService) {
    super();
    this.foodTypeService = foodTypeService;
  }

  async listar(req, res) {
    const foodTypes = await this.foodTypeService.listarTipos();
    this.responder(res, 200, { foodTypes });
  }
}

module.exports = new FoodTypeController(foodTypeService);
