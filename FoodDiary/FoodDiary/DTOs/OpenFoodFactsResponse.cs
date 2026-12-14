using System.Text.Json.Serialization;

namespace FoodDiary.DTOs
{
    public class OpenFoodFactsResponse
    {
        [JsonPropertyName("products")]
        public List<OffProduct> Products { get; set; } = new();
    }

    public class OffProduct
    {
        [JsonPropertyName("product_name")]
        public string ProductName { get; set; } = string.Empty;

        [JsonPropertyName("nutriments")]
        public Nutriments Nutriments { get; set; } = new();
    }

    public class Nutriments
    {
        [JsonPropertyName("energy-kcal_100g")]
        public double? EnergyKcal100g { get; set; }

        [JsonPropertyName("proteins_100g")]
        public double? Proteins100g { get; set; }

        [JsonPropertyName("fat_100g")]
        public double? Fat100g { get; set; }

        [JsonPropertyName("carbohydrates_100g")]
        public double? Carbohydrates100g { get; set; }
    }
}