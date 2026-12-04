namespace FoodDiary.DTOs
{
    public class CalculateResponse
    {
        public string Name { get; set; } = string.Empty;
        public double WeightG { get; set; }
        public double Kcal { get; set; }
        public double Protein { get; set; }
        public double Fat { get; set; }
        public double Carbs { get; set; }

    }
}
