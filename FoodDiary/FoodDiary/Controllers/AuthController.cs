using FoodDiary.DTOs;
using FoodDiary.Services;
using Microsoft.AspNetCore.Mvc;

namespace FoodDiary.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AuthService _authService;

        public AuthController(AuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var result = await _authService.RegisterAsync(request);

            if (!result)
            {
                return BadRequest(new { message = "Пользователь с таким email уже существует" });
            }

            return Ok(new { message = "Успешная регистрация" });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var token = await _authService.LoginAsync(request);

            if (token == null)
            {
                return Unauthorized(new { message = "Неверный логин или пароль" });
            }

            return Ok(new
            {
                Token = token,
                Message = "Вход выполнен"
            });
        }
    }
}
