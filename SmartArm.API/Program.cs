
using SmartArm.API.Hubs;
using SmartArm.API.Interfaces;
using SmartArm.API.Services;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers();

// SignalR
builder.Services.AddSignalR();

// MQTT service
builder.Services.AddSingleton<MqttService>();

builder.Services.AddSingleton<IMqttService>(provider =>
    provider.GetRequiredService<MqttService>());

builder.Services.AddHostedService<MqttService>(provider =>
    provider.GetRequiredService<MqttService>());

// CORS for the React frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactFrontend", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173",
                "https://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseHttpsRedirection();

app.UseCors("ReactFrontend");

app.MapControllers();

app.MapHub<RobotHub>("/hubs/robot");

app.MapGet("/", () => new
{
    name = "SmartArm API",
    status = "Running"
});

app.Run();
