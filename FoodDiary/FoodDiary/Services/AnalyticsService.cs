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


        // Получение статистики по дням
        public async Task<IEnumerable<DailyStatsDto>> GetDailyStats(int userId, DateTime startDate, DateTime endDate) 
        {
            var entries = await _context.FoodEntry.Where(e => e.UserId == userId && e.Date >= startDate && e.Date <= endDate).ToListAsync();
            
            return entries.GroupBy(e => e.Date.Date).Select(g => new DailyStatsDto 
            {
                Date = g.Key,
                SumKcal = Math.Round(g.Sum(e => e.TotalKcal), 1),
                SumProtein = Math.Round(g.Sum(e => e.TotalProtein), 1),
                SumCarbs = Math.Round(g.Sum(e => e.TotalCarbs), 1),
                SumFat = Math.Round(g.Sum(e => e.TotalFat), 1)

            }).OrderBy(s =>  s.Date).ToList();
        
        }


        // Получение общего баланса БЖУ
        public async Task<object> GetMacroBalance(int userId, DateTime startDate, DateTime endDate) 
        {
            var entries = await _context.FoodEntry.Where(e => e.UserId == userId && e.Date >= startDate && e.Date <= endDate).ToListAsync();

            return new
            {
                Protein = Math.Round(entries.Sum(e => e.TotalProtein), 1),
                Fat = Math.Round(entries.Sum(e => e.TotalFat), 1),
                Carbs = Math.Round(entries.Sum(e => e.TotalCarbs), 1)
            };
        }

    }
}
