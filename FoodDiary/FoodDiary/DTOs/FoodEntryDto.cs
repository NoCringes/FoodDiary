namespace FoodDiary.DTOs
{
    public class FoodEntryDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public double Weight { get; set; }
        public double TotalKcal { get; set; }
        public double TotalProtein { get; set; }
        public double TotalFat { get; set; }
        public double TotalCarbs { get; set; }
        public double Kcal100g { get; set; }
        public double Protein100g { get; set; }
        public double Fat100g { get; set; }
        public double Carbs100g { get; set; }
    }
}
