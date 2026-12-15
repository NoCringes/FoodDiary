using System.ComponentModel.DataAnnotations;

namespace FoodDiary.DTOs
{
    public class ProfileDto
    {
        [Range(20, 400, ErrorMessage = "Вес должен быть от 20 до 400 кг")]
        public double Weight { get; set; }

        [Range(80, 260, ErrorMessage = "Рост должен быть от 80 до 260 см")]
        public int Height { get; set; }

        [Range(10, 120, ErrorMessage = "Возраст должен быть от 10 до 120 лет")]
        public int Age { get; set; }

        [Required]
        [RegularExpression("^(?i)(male|female)$", ErrorMessage = "Пол должен быть 'male' или 'female'")]
        public string Gender { get; set; } = string.Empty;

        [Required]
        [RegularExpression("^(?i)(lose|gain|maintain)$", ErrorMessage = "Цель должна быть 'lose', 'gain' или 'maintain'")]
        public string Goal { get; set; } = string.Empty;

        [Range(1.1, 2.5, ErrorMessage = "Уровень активности должен быть от 1.1 до 2.5")]
        public double ActivityLevel { get; set; }
    }
}
