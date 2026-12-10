FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY ["UpsEmployeePortal.Api.csproj", "./"]
RUN dotnet restore "UpsEmployeePortal.Api.csproj"

COPY . .
RUN dotnet publish "UpsEmployeePortal.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
EXPOSE 8080

COPY --from=build /app/publish .
RUN mkdir -p /app/wwwroot/uploads/profiles

ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} exec dotnet UpsEmployeePortal.Api.dll"]
