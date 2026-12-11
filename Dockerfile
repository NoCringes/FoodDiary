FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
# Копируем csproj из папки FoodDiary
COPY ["FoodDiary/FoodDiary.csproj", "FoodDiary/"]
RUN dotnet restore "./FoodDiary/FoodDiary.csproj"
# Копируем всё остальное
COPY . .
# Переходим в папку с проектом для сборки
WORKDIR "/src/FoodDiary"
RUN dotnet build "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "FoodDiary.dll"]