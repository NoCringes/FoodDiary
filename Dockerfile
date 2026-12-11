FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
# Указываем правильный путь: FoodDiary/FoodDiary/
COPY ["FoodDiary/FoodDiary/FoodDiary.csproj", "FoodDiary/FoodDiary/"]
RUN dotnet restore "./FoodDiary/FoodDiary/FoodDiary.csproj"
COPY . .
# Переходим в папку, где лежит csproj
WORKDIR "/src/FoodDiary/FoodDiary"
RUN dotnet build "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/build

FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./FoodDiary.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false