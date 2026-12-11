# Этап 1: Базовый образ для запуска (рантайм)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
WORKDIR /app
EXPOSE 8080

# Этап 2: Сборка проекта
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["FoodDiary/FoodDiary/FoodDiary.csproj", "FoodDiary/FoodDiary/"]
RUN dotnet restore "./FoodDiary/FoodDiary/FoodDiary.csproj"
COPY . .
WORKDIR "/src/FoodDiary/FoodDiary"
RUN dotnet build "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/build

# Этап 3: Публикация
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

# Этап 4: Финальный образ
FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "FoodDiary.dll"]