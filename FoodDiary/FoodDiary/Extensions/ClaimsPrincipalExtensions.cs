using System.Security.Claims;

namespace FoodDiary.Extensions
{
    public static class ClaimsPrincipalExtensions
    {
        public static bool TryGetUserId(this ClaimsPrincipal user, out int userId)
        {
            var rawId = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(rawId, out userId);
        }
    }
}
