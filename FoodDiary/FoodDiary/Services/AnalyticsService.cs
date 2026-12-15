using FoodDiary.Data;
using FoodDiary.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FoodDiary.Services
{
    public class AnalyticsService
    {
        private readonly AppDbContext _context;

        public AnalyticsService(AppDbContext context)
        {
            _context = context;
        }

        // Получение статистики по дням (интервал [startDate, endExclusiveDate))
        public async Task<IEnumerable<DailyStatsDto>> GetDailyStats(int userId, DateTime startDate, DateTime endExclusiveDate)
        {
            var entries = await _context.FoodEntry
                .Where(e => e.UserId == userId && e.Date >= startDate && e.Date < endExclusiveDate)
                .Select(e => new { e.Date, e.TotalKcal, e.TotalProtein, e.TotalFat, e.TotalCarbs })
                .ToListAsync();

            return entries
                .GroupBy(e => e.Date.Date)
                .Select(g => new DailyStatsDto
                {
                    Date = g.Key,
                    SumKcal = Math.Round(g.Sum(e => e.TotalKcal), 1),
                    SumProtein = Math.Round(g.Sum(e => e.TotalProtein), 1),
                    SumCarbs = Math.Round(g.Sum(e => e.TotalCarbs), 1),
                    SumFat = Math.Round(g.Sum(e => e.TotalFat), 1)
                })
                .OrderBy(s => s.Date)
                .ToList();
        }

        // Получение общего баланса БЖУ (интервал [startDate, endExclusiveDate))
        public async Task<MacroBalanceDto> GetMacroBalance(int userId, DateTime startDate, DateTime endExclusiveDate)
        {
            var entries = await _context.FoodEntry
                .Where(e => e.UserId == userId && e.Date >= startDate && e.Date < endExclusiveDate)
                .Select(e => new { e.TotalProtein, e.TotalFat, e.TotalCarbs })
                .ToListAsync();

            return new MacroBalanceDto
            {
                Protein = Math.Round(entries.Sum(e => e.TotalProtein), 1),
                Fat = Math.Round(entries.Sum(e => e.TotalFat), 1),
                Carbs = Math.Round(entries.Sum(e => e.TotalCarbs), 1)
            };
        }
    }
}
