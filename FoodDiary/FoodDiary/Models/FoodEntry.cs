namespace FoodDiary.Models
{
    public class FoodEntry
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int ProductId { get; set; }
        public DateTime Date { get; set; }
        public double Weight { get; set; }
        public double TotalKcal { get; set; }
        public double TotalProtein { get; set; }
        public double TotalFat { get; set; }
        public double TotalCarbs { get; set; }

        public User? User { get; set; }
        public CachedProduct? Product { get; set; }

    }
}
