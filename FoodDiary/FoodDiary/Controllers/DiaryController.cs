using FoodDiary.Data;
using FoodDiary.DTOs;
using FoodDiary.Models;
using FoodDiary.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace FoodDiary.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class DiaryController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly NutritionCalculatorService _calculatorService;

        public DiaryController(AppDbContext context, NutritionCalculatorService calculatorService)
        {
            _context = context;
            _calculatorService = calculatorService;
        }

        // GET: api/diary
        [HttpGet]
        public async Task<ActionResult<IEnumerable<FoodEntry>>> GetUserDiary()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var entries = await _context.FoodEntry
                .Include(e => e.Product)
                .Where(e => e.UserId == userId)
                .OrderByDescending(e => e.Date)
                .ToListAsync();

            return Ok(entries);
        }

        // POST: api/diary
        [HttpPost]
        public async Task<ActionResult<FoodEntry>> AddEntry([FromBody] AddEntryRequest request)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var product = await _context.CachedProducts.FirstOrDefaultAsync(p => p.Id == request.ProductId);
            if (product == null) return BadRequest("Продукт не найден");

            var calcRequest = new CalculateRequest
            {
                Name = product.Name,
                WeightG = request.Weight,
                Kcal100g = product.Kcal100g,
                Protein100g = product.Protein100g,
                Fat100g = product.Fat100g,
                Carbs100g = product.Carbs100g
            };

            var calcResult = _calculatorService.CalculatePortion(calcRequest);

            var entry = new FoodEntry
            {
                UserId = userId,
                ProductId = product.Id,
                Date = request.Date,
                Weight = request.Weight,
                TotalKcal = calcResult.Kcal,
                TotalProtein = calcResult.Protein,
                TotalFat = calcResult.Fat,
                TotalCarbs = calcResult.Carbs
            };

            _context.FoodEntry.Add(entry);
            await _context.SaveChangesAsync();

            return Ok(entry);
        }

        // PUT: api/diary/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEntry(int id, [FromBody] AddEntryRequest request)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            // Ищем запись по ID и проверяем, что она принадлежит текущему пользователю
            var entry = await _context.FoodEntry.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (entry == null) return NotFound("Запись не найдена");

            // Если пользователь меняет продукт, нужно проверить, существует ли новый
            var product = await _context.CachedProducts.FirstOrDefaultAsync(p => p.Id == request.ProductId);
            if (product == null) return BadRequest("Продукт не найден");

            // Пересчитываем КБЖУ под новый вес/продукт
            var calcRequest = new CalculateRequest
            {
                Name = product.Name,
                WeightG = request.Weight,
                Kcal100g = product.Kcal100g,
                Protein100g = product.Protein100g,
                Fat100g = product.Fat100g,
                Carbs100g = product.Carbs100g
            };
            var calcResult = _calculatorService.CalculatePortion(calcRequest);

            // Обновляем поля
            entry.ProductId = product.Id;
            entry.Date = request.Date;
            entry.Weight = request.Weight;
            entry.TotalKcal = calcResult.Kcal;
            entry.TotalProtein = calcResult.Protein;
            entry.TotalFat = calcResult.Fat;
            entry.TotalCarbs = calcResult.Carbs;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/diary/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEntry(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            // Ищем запись по ID и проверяем, что она принадлежит текущему пользователю (защита от удаления чужого)
            var entry = await _context.FoodEntry.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (entry == null) return NotFound("Запись не найдена");

            _context.FoodEntry.Remove(entry);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}