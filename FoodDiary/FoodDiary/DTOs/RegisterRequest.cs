using System.ComponentModel.DataAnnotations;

namespace FoodDiary.DTOs
{
    public class RegisterRequest
    {
        [Required(ErrorMessage = "Введите email")]
        [EmailAddress(ErrorMessage = "Некорректный формат email")]
        [MaxLength(255)]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Введите пароль")]
        [MinLength(6, ErrorMessage = "Пароль должен содержать минимум 6 символов")]
        [MaxLength(100)]
        public string Password { get; set; } = string.Empty;
    }
}
