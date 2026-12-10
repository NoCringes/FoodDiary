using FoodDiary.Data;
using FoodDiary.DTOs;
using FoodDiary.Models;
using FoodDiary.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace FoodDiary.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class ProfileController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly NutritionCalculatorService _calculatorService;

        public ProfileController(AppDbContext context, NutritionCalculatorService calculatorService)
        {
            _context = context;
            _calculatorService = calculatorService;
        }

        // GET: api/profile
        [HttpGet]
        public async Task<ActionResult<Profile>> GetProfile()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); // Берем из токена

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);

            if (profile == null) return NotFound("Профиль не найден");

            return Ok(profile);
        }

        // POST: api/profile (Создание)
        [HttpPost]
        public async Task<ActionResult<Profile>> CreateProfile([FromBody] ProfileDto request)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); // Берем из токена

            // Проверять userExists больше не нужно, так как токен уже подтвердил, что юзер есть

            var profileExists = await _context.Profile.AnyAsync(p => p.UserId == userId);

            if (profileExists) return BadRequest("Профиль уже существует. Используйте PUT для обновления.");

            var profile = new Profile
            {
                UserId = userId,
                Weight = request.Weight,
                Height = request.Height,
                Age = request.Age,
                Gender = request.Gender,
                Goal = request.Goal,
                ActivityLevel = request.ActivityLevel
            };

            _context.Profile.Add(profile);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProfile), null, profile);
        }

        // PUT: api/profile (Обновление)
        [HttpPut]
        public async Task<IActionResult> UpdateProfile([FromBody] ProfileDto request)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); // Берем из токена

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null) return NotFound("Профиль не найден. Используйте POST для создания.");

            profile.Weight = request.Weight;
            profile.Height = request.Height;
            profile.Age = request.Age;
            profile.Gender = request.Gender;
            profile.Goal = request.Goal;
            profile.ActivityLevel = request.ActivityLevel;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/profile (Удаление)
        [HttpDelete]
        public async Task<IActionResult> DeleteProfile()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); // Берем из токена

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null) return NotFound("Профиль не найден");

            _context.Profile.Remove(profile);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/profile/norm (Расчет нормы)
        [HttpGet("norm")]
        public async Task<ActionResult<NutritionNormDto>> GetNorm()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value); // Берем из токена

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null) return NotFound("Сначала заполните профиль");

            var norm = _calculatorService.CalculateNorm(profile);
            return Ok(norm);
        }
    }
}