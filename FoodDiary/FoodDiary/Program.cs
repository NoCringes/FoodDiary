using FoodDiary.Data;
using Microsoft.EntityFrameworkCore;
using FoodDiary.Services;


var builder = WebApplication.CreateBuilder(args);

//Подключение к PostgreSQL
builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

//добавлнеие контроллеров
builder.Services.AddControllers();

//добавление сервиса
builder.Services.AddScoped<NutritionCalculatorService>();


//создание политики безопасности для следующих лаб
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
    });
});

//сборка
var app  = builder.Build();

//middleware 
app.UseCors("AllowAll");
app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

//запуск
app.Run();

