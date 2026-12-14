using FoodDiary.Data;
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

        // GET: api/products/search?query=продукт
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<CachedProduct>>> SearchProducts([FromQuery] string query)
        {
            if (string.IsNullOrWhiteSpace(query))
                return BadRequest("Введите название продукта");

            //Ищем в кэше (базе)
            var cachedProducts = await _context.CachedProducts
                .Where(p => p.Name.ToLower().Contains(query.ToLower()))
                .Take(10)
                .ToListAsync();

            if (cachedProducts.Any())
            {
                return Ok(cachedProducts); // Нашли в кэше — быстро отдаем
            }

            //Если в кэше пусто — идем в Open Food Facts
            try
            {
                var offProducts = await _offService.SearchProductsAsync(query);

                if (!offProducts.Any())
                    return NotFound("Продукты не найдены");

                //Сохраняем найденные продукты в кэш
                var newProducts = new List<CachedProduct>();
                foreach (var offProduct in offProducts)
                {
                    var product = new CachedProduct
                    {
                        Name = offProduct.ProductName,
                        Kcal100g = offProduct.Nutriments.EnergyKcal100g ?? 0,
                        Protein100g = offProduct.Nutriments.Proteins100g ?? 0,
                        Fat100g = offProduct.Nutriments.Fat100g ?? 0,
                        Carbs100g = offProduct.Nutriments.Carbohydrates100g ?? 0
                    };
                    newProducts.Add(product);
                }

                _context.CachedProducts.AddRange(newProducts);
                await _context.SaveChangesAsync();

                return Ok(newProducts);
            }
            catch (Exception ex)
            {
                // Если внешний сервис недоступен, возвращаем ошибку
                return StatusCode(500, $"Ошибка при запросе к Open Food Facts: {ex.Message}");
            }
        }

        // GET: api/products (получить все продукты из кэша - для теста)
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CachedProduct>>> GetCachedProducts()
        {
            return await _context.CachedProducts.ToListAsync();
        }
    }
}