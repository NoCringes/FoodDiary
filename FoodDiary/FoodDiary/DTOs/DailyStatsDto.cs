namespace FoodDiary.DTOs
{
    public class DailyStatsDto
    {
        public DateTime Date { get; set; }
        public double SumKcal { get; set; }
        public double SumProtein { get; set; }
        public double SumFat { get; set; }
        public double SumCarbs { get; set; }
    }
}
