using FoodDiary.Data;
using FoodDiary.DTOs;
using FoodDiary.Extensions;
using FoodDiary.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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

        public AnalyticsController(
            AppDbContext context,
            AnalyticsService analyticsService,
            NutritionCalculatorService calculatorService)
        {
            _context = context;
            _analyticsService = analyticsService;
            _calculatorService = calculatorService;
        }

        // GET: api/analytics/calories
        [HttpGet("calories")]
        public async Task<ActionResult<IEnumerable<DailyStatsDto>>> GetCalories(
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var (startDate, endExclusive) = NormalizeDateRange(from, to);
            if (endExclusive <= startDate)
                return BadRequest(new { message = "Дата окончания должна быть не раньше даты начала" });

            var stats = await _analyticsService.GetDailyStats(userId, startDate, endExclusive);
            return Ok(stats);
        }

        // GET: api/analytics/macros
        [HttpGet("macros")]
        public async Task<ActionResult<MacroBalanceDto>> GetMacros(
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var (startDate, endExclusive) = NormalizeDateRange(from, to);
            if (endExclusive <= startDate)
                return BadRequest(new { message = "Дата окончания должна быть не раньше даты начала" });

            var macros = await _analyticsService.GetMacroBalance(userId, startDate, endExclusive);
            return Ok(macros);
        }

        // GET: api/analytics/norm
        [HttpGet("norm")]
        public async Task<ActionResult<NutritionNormDto>> GetNorm()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
                return NotFound(new { message = "Сначала заполните профиль" });

            var norm = _calculatorService.CalculateNorm(profile);
            return Ok(norm);
        }

        private static (DateTime startDate, DateTime endExclusive) NormalizeDateRange(DateTime? from, DateTime? to)
        {
            var startDate = (from ?? DateTime.UtcNow.AddDays(-6)).Date;
            var endExclusive = (to ?? DateTime.UtcNow).Date.AddDays(1);
            return (startDate, endExclusive);
        }
    }
}
