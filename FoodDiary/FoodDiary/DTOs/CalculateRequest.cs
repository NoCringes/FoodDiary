namespace FoodDiary.DTOs
{
    public class CalculateRequest
    {
        public string Name { get; set; } = string.Empty;
        public double WeightG { get; set; }
        public double Kcal100g { get; set; }
        public double Protein100g { get; set; }
        public double Fat100g { get; set; }
        public double Carbs100g { get; set; }


    }
}
