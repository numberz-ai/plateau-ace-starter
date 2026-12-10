using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Registration.Api.Data;
using Registration.Api.Endpoints;
using Registration.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<RegistrationDb>((sp, o) =>
    o.UseSqlite(sp.GetRequiredService<IConfiguration>().GetConnectionString("Registration")));
builder.Services.AddSingleton<WorkshopClock>();
builder.Services.AddSingleton<IClock>(sp => sp.GetRequiredService<WorkshopClock>());
builder.Services.AddSingleton<EnrollmentRules>();
builder.Services.AddScoped<AuditLog>();
builder.Services.AddScoped<RegistrationService>();
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<RegistrationDb>();
    if (db.Database.EnsureCreated())
        Seed.Load(db);
}

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();

app.MapGet("/", () => Results.Redirect("/swagger"));
app.MapRegistration();

app.Run();

public partial class Program;
