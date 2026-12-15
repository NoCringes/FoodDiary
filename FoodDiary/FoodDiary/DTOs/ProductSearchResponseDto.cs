using FoodDiary.Models;

namespace FoodDiary.DTOs
{
    public class ProductSearchResponseDto
    {
        public string Source { get; set; } = string.Empty;
        public List<CachedProduct> Products { get; set; } = new();
    }
}
