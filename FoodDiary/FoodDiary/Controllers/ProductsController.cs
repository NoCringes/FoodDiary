using FoodDiary.Data;
using FoodDiary.DTOs;
using FoodDiary.Models;
using FoodDiary.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FoodDiary.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ProductsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly OpenFoodFactsService _offService;

        public ProductsController(AppDbContext context, OpenFoodFactsService offService)
        {
            _context = context;
            _offService = offService;
        }

        // GET: api/products/search?query=продукт&forceRefresh=false
        [HttpGet("search")]
        public async Task<ActionResult<ProductSearchResponseDto>> SearchProducts(
            [FromQuery] string query,
            [FromQuery] bool forceRefresh = false)
        {
            if (string.IsNullOrWhiteSpace(query))
                return BadRequest(new { message = "Введите название продукта" });

            var trimmedQuery = query.Trim();
            var normalizedQuery = trimmedQuery.ToLower();

            // Сначала проверяем локальный кэш (если не запрошено принудительное обновление из OFF)
            if (!forceRefresh)
            {
                var cachedProducts = await _context.CachedProducts
                    .Where(p => p.Name.ToLower().Contains(normalizedQuery))
                    .Take(15)
                    .ToListAsync();

                if (cachedProducts.Any())
                {
                    return Ok(new ProductSearchResponseDto
                    {
                        Source = "cache",
                        Products = cachedProducts
                    });
                }
            }

            // Идем во внешний API Open Food Facts
            try
            {
                var offProducts = await _offService.SearchProductsAsync(trimmedQuery);

                if (!offProducts.Any())
                    return NotFound(new { message = "Продукты не найдены" });

                // Дедуплицируем по названию (без учета регистра), чтобы не плодить дубли в БД
                var distinctOff = offProducts
                    .GroupBy(p => p.ProductName.Trim().ToLower())
                    .Select(g => g.First())
                    .ToList();

                var lowerNames = distinctOff
                    .Select(p => p.ProductName.Trim().ToLower())
                    .ToList();

                var existingProducts = await _context.CachedProducts
                    .Where(p => lowerNames.Contains(p.Name.ToLower()))
                    .ToListAsync();

                var existingByName = existingProducts
                    .GroupBy(p => p.Name.Trim().ToLower())
                    .ToDictionary(g => g.Key, g => g.First());

                var newProducts = new List<CachedProduct>();
                var resultProducts = new List<CachedProduct>();

                foreach (var offProduct in distinctOff)
                {
                    var key = offProduct.ProductName.Trim().ToLower();
                    if (existingByName.TryGetValue(key, out var existing))
                    {
                        resultProducts.Add(existing);
                        continue;
                    }

                    var product = new CachedProduct
                    {
                        Name = offProduct.ProductName.Trim(),
                        Kcal100g = offProduct.Nutriments!.EnergyKcal100g ?? 0,
                        Protein100g = offProduct.Nutriments.Proteins100g ?? 0,
                        Fat100g = offProduct.Nutriments.Fat100g ?? 0,
                        Carbs100g = offProduct.Nutriments.Carbohydrates100g ?? 0
                    };

                    newProducts.Add(product);
                    resultProducts.Add(product);
                }

                if (newProducts.Any())
                {
                    _context.CachedProducts.AddRange(newProducts);
                    await _context.SaveChangesAsync();
                }

                return Ok(new ProductSearchResponseDto
                {
                    Source = "openfoodfacts",
                    Products = resultProducts
                });
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
            {
                return StatusCode(503, new { message = "Сервис Open Food Facts временно недоступен. Попробуйте позже." });
            }
        }

        // GET: api/products (получить все продукты из кэша)
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CachedProduct>>> GetCachedProducts()
        {
            return await _context.CachedProducts.OrderBy(p => p.Name).ToListAsync();
        }
    }
}
