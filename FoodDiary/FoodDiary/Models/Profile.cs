namespace FoodDiary.Models
{
    public class Profile
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public double Weight { get; set; }
        public int Height { get; set; }
        public int Age{ get; set; }
        public string Gender { get; set; } = string.Empty;
        public string Goal { get; set; } = string.Empty;
        public double ActivityLevel { get; set; }

        public User? user { get; set; }

    }
}
