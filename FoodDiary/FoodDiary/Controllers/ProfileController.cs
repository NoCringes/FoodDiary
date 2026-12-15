using FoodDiary.Data;
using FoodDiary.DTOs;
using FoodDiary.Extensions;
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
        public async Task<ActionResult<ProfileResponseDto>> GetProfile()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
                return NotFound(new { message = "Профиль не найден" });

            return Ok(ToDto(profile));
        }

        // POST: api/profile (Создание)
        [HttpPost]
        public async Task<ActionResult<ProfileResponseDto>> CreateProfile([FromBody] ProfileDto request)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var userExists = await _context.User.AnyAsync(u => u.Id == userId);
            if (!userExists)
                return Unauthorized(new { message = "Пользователь не найден" });

            var profileExists = await _context.Profile.AnyAsync(p => p.UserId == userId);
            if (profileExists)
                return BadRequest(new { message = "Профиль уже существует. Используйте PUT для обновления." });

            var profile = new Profile
            {
                UserId = userId,
                Weight = request.Weight,
                Height = request.Height,
                Age = request.Age,
                Gender = request.Gender.Trim().ToLowerInvariant(),
                Goal = request.Goal.Trim().ToLowerInvariant(),
                ActivityLevel = request.ActivityLevel
            };

            _context.Profile.Add(profile);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProfile), null, ToDto(profile));
        }

        // PUT: api/profile (Обновление)
        [HttpPut]
        public async Task<ActionResult<ProfileResponseDto>> UpdateProfile([FromBody] ProfileDto request)
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
                return NotFound(new { message = "Профиль не найден. Используйте POST для создания." });

            profile.Weight = request.Weight;
            profile.Height = request.Height;
            profile.Age = request.Age;
            profile.Gender = request.Gender.Trim().ToLowerInvariant();
            profile.Goal = request.Goal.Trim().ToLowerInvariant();
            profile.ActivityLevel = request.ActivityLevel;

            await _context.SaveChangesAsync();

            return Ok(ToDto(profile));
        }

        // DELETE: api/profile (Удаление)
        [HttpDelete]
        public async Task<IActionResult> DeleteProfile()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
                return NotFound(new { message = "Профиль не найден" });

            _context.Profile.Remove(profile);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/profile/norm (Расчет нормы)
        [HttpGet("norm")]
        public async Task<ActionResult<NutritionNormDto>> GetNorm()
        {
            if (!User.TryGetUserId(out var userId))
                return Unauthorized(new { message = "Некорректный токен авторизации" });

            var profile = await _context.Profile.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
                return NotFound(new { message = "Сначала заполните профиль" });

            var norm = _calculatorService.CalculateNorm(profile);
            return Ok(norm);
        }

        private static ProfileResponseDto ToDto(Profile profile) => new()
        {
            Id = profile.Id,
            UserId = profile.UserId,
            Weight = profile.Weight,
            Height = profile.Height,
            Age = profile.Age,
            Gender = profile.Gender,
            Goal = profile.Goal,
            ActivityLevel = profile.ActivityLevel
        };
    }
}
