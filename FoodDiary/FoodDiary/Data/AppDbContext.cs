using Microsoft.EntityFrameworkCore;
using FoodDiary.Models;

namespace FoodDiary.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<CachedProduct> CachedProducts { get; set; }
        public DbSet<User> User { get; set; }
        public DbSet<Profile> Profile { get; set; }
        public DbSet<FoodEntry> FoodEntry { get; set; }

    }
}
