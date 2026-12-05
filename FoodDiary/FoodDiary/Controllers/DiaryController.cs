using FoodDiary.Data;
using FoodDiary.Models;
using FoodDiary.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FoodDiary.Services;
using System.Data.SqlTypes;
using System.Net.WebSockets;


namespace FoodDiary.Controllers
{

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

        // api/diary/user/1
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<IEnumerable<FoodEntry>>> GetUserDiary(int userId)
        {
            var entries = await _context.FoodEntry
                .Include(e => e.Product)
                .Where(e => e.UserId == userId)
                .OrderByDescending(e => e.Date)
                .ToListAsync();

            return Ok(entries);
        }

        // api/diary
        [HttpPost]
        public async Task<ActionResult<FoodEntry>> AddEntry([FromBody] AddEntryRequest request)
        {
            var product = await _context.CachedProducts.FirstOrDefaultAsync(p => p.Id == request.ProductId);

            if (product == null)
            {
                return BadRequest("Продукт не найден");
            }
            
            var UserExists = await _context.User.AnyAsync(u => u.Id == request.UserId);
            if (!UserExists) 
            {
                return BadRequest("Пользователь не найден");
            }
            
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
                UserId = request.UserId,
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
    }
}
