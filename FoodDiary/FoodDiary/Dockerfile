FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Теперь мы копируем csproj прямо из корня контекста
COPY ["FoodDiary.csproj", "./"]
RUN dotnet restore "./FoodDiary.csproj"

# Копируем всё остальное
COPY . .
# Собираем проект (он тоже в корне)
RUN dotnet build "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "FoodDiary.dll"]