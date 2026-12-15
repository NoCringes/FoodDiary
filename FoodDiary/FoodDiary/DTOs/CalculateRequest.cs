using System.ComponentModel.DataAnnotations;

namespace FoodDiary.DTOs
{
    public class CalculateRequest
    {
        [Required]
        public string Name { get; set; } = string.Empty;

        [Range(0.1, 10000, ErrorMessage = "Вес порции должен быть больше нуля")]
        public double WeightG { get; set; }

        [Range(0, 1000)]
        public double Kcal100g { get; set; }

        [Range(0, 100)]
        public double Protein100g { get; set; }

        [Range(0, 100)]
        public double Fat100g { get; set; }

        [Range(0, 100)]
        public double Carbs100g { get; set; }
    }
}
