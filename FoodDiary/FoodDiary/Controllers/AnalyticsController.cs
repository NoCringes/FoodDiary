using FoodDiary.Data;
using FoodDiary.DTOs;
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
    public class AnalyticsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly AnalyticsService _analyticsService;
        private readonly NutritionCalculatorService _calculatorService;

        public AnalyticsController( AppDbContext context, AnalyticsService analyticsService, NutritionCalculatorService calculatorService)
        {
            _context = context;
            _analyticsService = analyticsService;
            _calculatorService = calculatorService;
        }

        // GET: api/analytics/calories
        [HttpGet("calories")]
        public async Task<ActionResult<IEnumerable<DailyStatsDto>>> GetCalories([FromQuery] DateTime? from = null, [FromQuery] DateTime? to = null)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var startDate = from ?? DateTime.UtcNow.AddDays(-7);
            var endDate = to ?? DateTime.UtcNow;

            var stats = await _analyticsService.GetDailyStats(userId, startDate, endDate);

            return Ok(stats);
        }

        // GET: api/analytics/macros
        [HttpGet("macros")]
        public async Task<ActionResult<object>> GetMacros([FromQuery] DateTime? from = null, [FromQuery] DateTime? to = null)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var startDate = from ?? DateTime.UtcNow.AddDays(-7);
            var endDate = to ?? DateTime.UtcNow;

            var macros = await _analyticsService.GetMacroBalance(userId, startDate, endDate);

            return Ok(macros);
        }

        // GET: api/analytics/norm
        [HttpGet("norm")]
        public async Task<ActionResult<NutritionNormDto>> GetNorm()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null) return NotFound("Сначала заполните профиль");

            var norm = _calculatorService.CalculateNorm(profile);
            return Ok(norm);
        }
    }
}