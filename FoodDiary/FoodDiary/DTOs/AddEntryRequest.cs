using System.ComponentModel.DataAnnotations;

namespace FoodDiary.DTOs
{
    public class AddEntryRequest
    {
        [Range(1, int.MaxValue, ErrorMessage = "Укажите корректный продукт")]
        public int ProductId { get; set; }

        [Range(0.1, 10000, ErrorMessage = "Вес порции должен быть от 0.1 до 10000 г")]
        public double Weight { get; set; }

        public DateTime Date { get; set; }
    }
}
