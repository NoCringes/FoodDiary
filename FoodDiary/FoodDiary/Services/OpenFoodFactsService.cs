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
            // Формируем URL для поиска. Ищем по названию, просим только нужные поля (чтобы ответ был быстрее)
            var url = $"https://world.openfoodfacts.org/cgi/search.pl?search_terms={query}&search_simple=1&action=process&json=1&page_size=10&fields=product_name,nutriments";

            var response = await _httpClient.GetAsync(url);
            response.EnsureSuccessStatusCode(); // Если ошибка (404, 500), выбросит исключение

            var jsonString = await response.Content.ReadAsStringAsync();

            // Парсим JSON в наши DTO
            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            var offResponse = JsonSerializer.Deserialize<OpenFoodFactsResponse>(jsonString, options);

            // Фильтруем продукты без калорий (они нам не нужны)
            var validProducts = offResponse?.Products
                .Where(p => p.Nutriments.EnergyKcal100g.HasValue
                         && p.Nutriments.Proteins100g.HasValue
                         && p.Nutriments.Fat100g.HasValue
                         && p.Nutriments.Carbohydrates100g.HasValue
                         && !string.IsNullOrWhiteSpace(p.ProductName))
                .ToList() ?? new List<OffProduct>();

            return validProducts;
        }
    }
}