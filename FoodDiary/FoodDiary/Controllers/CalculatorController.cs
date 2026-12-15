using FoodDiary.DTOs;
using FoodDiary.Services;
using Microsoft.AspNetCore.Mvc;

namespace FoodDiary.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CalculatorController : ControllerBase
    {
        private readonly NutritionCalculatorService _calculatorService;

        public CalculatorController(NutritionCalculatorService calculatorService)
        {
            _calculatorService = calculatorService;
        }

        // POST: api/calculator/portion
        [HttpPost("portion")]
        public ActionResult<CalculateResponse> CalculatePortion([FromBody] CalculateRequest request)
        {
            if (request.WeightG <= 0)
            {
                return BadRequest(new { message = "Вес порции должен быть больше нуля" });
            }

            var result = _calculatorService.CalculatePortion(request);
            return Ok(result);
        }
    }
}
