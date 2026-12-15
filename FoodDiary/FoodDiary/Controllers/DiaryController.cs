using FoodDiary.Data;
using FoodDiary.DTOs;
using FoodDiary.Extensions;
using FoodDiary.Models;
using FoodDiary.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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

        // GET: api/diary?date=2026-12-15 (или ?from=...&to=...)
        [HttpGet]
        public async Task<ActionResult<IEnumerable<FoodEntryDto>>> GetUserDiary(
            [FromQuery] DateTime? date = null,
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var query = _context.FoodEntry
                .Include(e => e.Product)
                .Where(e => e.UserId == userId);

            if (date.HasValue)
            {
                var dayStart = date.Value.Date;
                var dayEnd = dayStart.AddDays(1);
                query = query.Where(e => e.Date >= dayStart && e.Date < dayEnd);
            }
            else
            {
                if (from.HasValue)
                {
                    var rangeStart = from.Value.Date;
                    query = query.Where(e => e.Date >= rangeStart);
                }

                if (to.HasValue)
                {
                    var rangeEnd = to.Value.Date.AddDays(1);
                    query = query.Where(e => e.Date < rangeEnd);
                }
            }

            var entries = await query
                .OrderByDescending(e => e.Date)
                .ThenByDescending(e => e.Id)
                .ToListAsync();

            return Ok(entries.Select(e => ToDto(e, e.Product)));
        }

        // POST: api/diary
        [HttpPost]
        public async Task<ActionResult<FoodEntryDto>> AddEntry([FromBody] AddEntryRequest request)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var userExists = await _context.User.AnyAsync(u => u.Id == userId);
            if (!userExists)
                return Unauthorized(new { message = "Пользователь не найден" });

            var product = await _context.CachedProducts.FirstOrDefaultAsync(p => p.Id == request.ProductId);
            if (product == null)
                return BadRequest(new { message = "Продукт не найден" });

            var calcResult = CalculateNutrition(product, request.Weight);
            var entryDate = request.Date == default ? DateTime.UtcNow : request.Date;

            var entry = new FoodEntry
            {
                UserId = userId,
                ProductId = product.Id,
                Date = entryDate,
                Weight = request.Weight,
                TotalKcal = calcResult.Kcal,
                TotalProtein = calcResult.Protein,
                TotalFat = calcResult.Fat,
                TotalCarbs = calcResult.Carbs
            };

            _context.FoodEntry.Add(entry);
            await _context.SaveChangesAsync();

            return Ok(ToDto(entry, product));
        }

        // PUT: api/diary/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult<FoodEntryDto>> UpdateEntry(int id, [FromBody] AddEntryRequest request)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var entry = await _context.FoodEntry.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (entry == null)
                return NotFound(new { message = "Запись не найдена" });

            var product = await _context.CachedProducts.FirstOrDefaultAsync(p => p.Id == request.ProductId);
            if (product == null)
                return BadRequest(new { message = "Продукт не найден" });

            var calcResult = CalculateNutrition(product, request.Weight);

            entry.ProductId = product.Id;
            entry.Date = request.Date == default ? entry.Date : request.Date;
            entry.Weight = request.Weight;
            entry.TotalKcal = calcResult.Kcal;
            entry.TotalProtein = calcResult.Protein;
            entry.TotalFat = calcResult.Fat;
            entry.TotalCarbs = calcResult.Carbs;

            await _context.SaveChangesAsync();

            return Ok(ToDto(entry, product));
        }

        // DELETE: api/diary/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEntry(int id)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var entry = await _context.FoodEntry.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (entry == null)
                return NotFound(new { message = "Запись не найдена" });

            _context.FoodEntry.Remove(entry);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private CalculateResponse CalculateNutrition(CachedProduct product, double weight)
        {
            return _calculatorService.CalculatePortion(new CalculateRequest
            {
                Name = product.Name,
                WeightG = weight,
                Kcal100g = product.Kcal100g,
                Protein100g = product.Protein100g,
                Fat100g = product.Fat100g,
                Carbs100g = product.Carbs100g
            });
        }

        private static FoodEntryDto ToDto(FoodEntry entry, CachedProduct? product) => new()
        {
            Id = entry.Id,
            ProductId = entry.ProductId,
            ProductName = product?.Name ?? string.Empty,
            Date = entry.Date,
            Weight = entry.Weight,
            TotalKcal = entry.TotalKcal,
            TotalProtein = entry.TotalProtein,
            TotalFat = entry.TotalFat,
            TotalCarbs = entry.TotalCarbs,
            Kcal100g = product?.Kcal100g ?? 0,
            Protein100g = product?.Protein100g ?? 0,
            Fat100g = product?.Fat100g ?? 0,
            Carbs100g = product?.Carbs100g ?? 0
        };
    }
}
