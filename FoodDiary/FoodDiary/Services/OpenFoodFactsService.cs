using FoodDiary.DTOs;
using System.Text.Json;

namespace FoodDiary.Services
{
    public class OpenFoodFactsService
    {
        private readonly HttpClient _httpClient;

        public OpenFoodFactsService(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        public async Task<List<OffProduct>> SearchProductsAsync(string query)
        {
            var encodedQuery = Uri.EscapeDataString(query.Trim());
            var url = $"https://world.openfoodfacts.org/cgi/search.pl?search_terms={encodedQuery}&search_simple=1&action=process&json=1&page_size=10&fields=product_name,nutriments";

            using var response = await _httpClient.GetAsync(url);
            response.EnsureSuccessStatusCode();

            var jsonString = await response.Content.ReadAsStringAsync();

            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            var offResponse = JsonSerializer.Deserialize<OpenFoodFactsResponse>(jsonString, options);

            var validProducts = offResponse?.Products?
                .Where(p => p != null
                         && p.Nutriments != null
                         && p.Nutriments.EnergyKcal100g.HasValue
                         && p.Nutriments.Proteins100g.HasValue
                         && p.Nutriments.Fat100g.HasValue
                         && p.Nutriments.Carbohydrates100g.HasValue
                         && !string.IsNullOrWhiteSpace(p.ProductName))
                .ToList() ?? new List<OffProduct>();

            return validProducts;
        }
    }
}
