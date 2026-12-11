
using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using MQTTnet;
using SmartArm.API.Hubs;
using SmartArm.API.Interfaces;
using SmartArm.API.Models;

namespace SmartArm.API.Services;

public class MqttService : BackgroundService, IMqttService
{
    private readonly IMqttClient _client;
    private readonly MqttClientFactory _factory;
    private readonly IHubContext<RobotHub> _hubContext;
    private readonly ILogger<MqttService> _logger;

    private readonly string _host;
    private readonly int _port;
    private readonly string _clientId;
    private readonly string _topicPrefix;

    private volatile RobotState? _currentState;
    private volatile bool _subscribed;

    private readonly JsonSerializerOptions _jsonOptions =
        new(JsonSerializerDefaults.Web);

    private static readonly string[] Motors =
    {
        "base",
        "shoulder",
        "elbow",
        "gripper"
    };

    public bool IsConnected =>
        _client.IsConnected && _subscribed;

    public RobotState? CurrentState => _currentState;

    public MqttService(
        IConfiguration configuration,
        IHubContext<RobotHub> hubContext,
        ILogger<MqttService> logger)
    {
        _hubContext = hubContext;
        _logger = logger;

        _host = configuration["Mqtt:Host"]
            ?? "broker.emqx.io";

        _port = configuration.GetValue<int>(
            "Mqtt:Port", 1883);

        _clientId = configuration["Mqtt:ClientId"]
            ?? "smartarm-8f72c19a-api";

        _topicPrefix = configuration["Mqtt:TopicPrefix"]
            ?? "smartarm/8f72c19a";

        _factory = new MqttClientFactory();
        _client = _factory.CreateMqttClient();

        _client.ApplicationMessageReceivedAsync
            += OnMessageReceivedAsync;

        _client.DisconnectedAsync += args =>
        {
            _subscribed = false;

            _logger.LogWarning("MQTT disconnected.");

            return Task.CompletedTask;
        };
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        var options = new MqttClientOptionsBuilder()
            .WithClientId(_clientId)
            .WithTcpServer(_host, _port)
            .WithCleanSession()
            .Build();

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!_client.IsConnected)
                {
                    _subscribed = false;

                    _logger.LogInformation(
                        "Connecting to MQTT broker...");

                    await _client.ConnectAsync(
                        options,
                        stoppingToken);
                }

                if (_client.IsConnected && !_subscribed)
                {
                    var subscription = _factory
                        .CreateSubscribeOptionsBuilder()
                        .WithTopicFilter(
                            $"{_topicPrefix}/state")
                        .Build();

                    await _client.SubscribeAsync(
                        subscription,
                        stoppingToken);

                    _subscribed = true;

                    _logger.LogInformation(
                        "MQTT connected and subscribed!");
                }
            }
            catch (Exception ex)
                when (!stoppingToken.IsCancellationRequested)
            {
                _logger.LogWarning(
                    ex, "MQTT connection failed.");
            }

            await Task.Delay(3000, stoppingToken);
        }
    }

    private async Task OnMessageReceivedAsync(
        MqttApplicationMessageReceivedEventArgs args)
    {
        try
        {
            if (args.ApplicationMessage.Topic
                != $"{_topicPrefix}/state")
            {
                return;
            }

            var payload = args.ApplicationMessage
                .ConvertPayloadToString();

            if (string.IsNullOrWhiteSpace(payload))
                return;

            var state = JsonSerializer.Deserialize<RobotState>(
                payload,
                _jsonOptions);

            if (state is null)
                return;

            if (new[]
                {
                    state.Base,
                    state.Shoulder,
                    state.Elbow,
                    state.Gripper
                }.Any(angle => angle < 0 || angle > 180))
            {
                return;
            }

            _currentState = state;

            _logger.LogInformation(
                "Robot state received: {State}", payload);

            await _hubContext.Clients.All.SendAsync(
                "RobotStateUpdated",
                state);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex, "Error processing MQTT message.");
        }
    }

    public async Task MoveServoAsync(
        string motor,
        int angle,
        CancellationToken cancellationToken = default)
    {
        motor = motor.Trim().ToLowerInvariant();

        if (!Motors.Contains(motor))
            throw new ArgumentException("Invalid motor.");

        if (angle < 0 || angle > 180)
            throw new ArgumentException("Invalid angle.");

        if (!IsConnected)
            throw new InvalidOperationException(
                "MQTT is not connected.");

        var message = new MqttApplicationMessageBuilder()
            .WithTopic($"{_topicPrefix}/command/{motor}")
            .WithPayload(angle.ToString(
                System.Globalization.CultureInfo.InvariantCulture))
            .Build();

        try
        {
            await _client.PublishAsync(
                message,
                cancellationToken);
        }
        catch (Exception ex)
            when (!cancellationToken.IsCancellationRequested)
        {
            throw new InvalidOperationException(
                "MQTT publish failed.", ex);
        }

        _logger.LogInformation(
            "Command sent: {Motor} -> {Angle}",
            motor,
            angle);
    }

    public async Task MoveHomeAsync(
        CancellationToken cancellationToken = default)
    {
        foreach (var motor in Motors)
        {
            await MoveServoAsync(
                motor,
                90,
                cancellationToken);
        }
    }
}
