namespace FoodDiary.DTOs
{
    public class AddEntryRequest
    {
        public int UserId { get; set; }
        public int ProductId { get; set; }
        public double Weight { get; set; }
        public DateTime Date { get; set; }

    }
}
