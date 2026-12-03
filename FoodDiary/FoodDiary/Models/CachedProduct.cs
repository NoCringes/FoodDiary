namespace FoodDiary.Models
{
    public class CachedProduct
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public double Kcal100g { get; set; }
        public double Protein100g { get; set; }
        public double Fat100g { get; set; }
        public double Carbs100g { get; set; }

    }
}
