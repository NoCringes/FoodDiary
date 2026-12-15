using FoodDiary.DTOs;
using FoodDiary.Models;

namespace FoodDiary.Services
{
    public class NutritionCalculatorService
    {
        // Пересчет КБЖУ под конкретную порцию
        public CalculateResponse CalculatePortion(CalculateRequest request)
        {
            double factor = request.WeightG / 100.0;

            return new CalculateResponse
            {
                Name = request.Name,
                WeightG = request.WeightG,
                Kcal = Math.Round(request.Kcal100g * factor, 1),
                Protein = Math.Round(request.Protein100g * factor, 1),
                Fat = Math.Round(request.Fat100g * factor, 1),
                Carbs = Math.Round(request.Carbs100g * factor, 1)
            };
        }

        // Расчет суточной нормы по формуле Миффлина-Сан Жеора
        public NutritionNormDto CalculateNorm(Profile profile)
        {
            var gender = profile.Gender.Trim().ToLowerInvariant();
            var goal = profile.Goal.Trim().ToLowerInvariant();

            double bmr = gender switch
            {
                "male" => 10 * profile.Weight + 6.25 * profile.Height - 5 * profile.Age + 5,
                "female" => 10 * profile.Weight + 6.25 * profile.Height - 5 * profile.Age - 161,
                _ => throw new ArgumentException("Некорректное значение пола. Допустимо: male, female.")
            };

            // Общий расход калорий (TDEE) с учетом активности
            double totalKcal = bmr * profile.ActivityLevel;

            double proteinPercent, fatPercent, carbsPercent;
            switch (goal)
            {
                case "lose":
                    totalKcal *= 0.8;
                    proteinPercent = 0.45;
                    fatPercent = 0.35;
                    carbsPercent = 0.20;
                    break;
                case "gain":
                    totalKcal *= 1.15;
                    proteinPercent = 0.30;
                    fatPercent = 0.15;
                    carbsPercent = 0.55;
                    break;
                case "maintain":
                    proteinPercent = 0.30;
                    fatPercent = 0.30;
                    carbsPercent = 0.40;
                    break;
                default:
                    throw new ArgumentException("Некорректная цель. Допустимо: lose, gain, maintain.");
            }

            return new NutritionNormDto
            {
                Kcal = Math.Round(totalKcal, 0),
                Protein = Math.Round((totalKcal * proteinPercent) / 4, 1),
                Fat = Math.Round((totalKcal * fatPercent) / 9, 1),
                Carbs = Math.Round((totalKcal * carbsPercent) / 4, 1)
            };
        }
    }
}
