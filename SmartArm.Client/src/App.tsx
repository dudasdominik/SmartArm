
import { useEffect, useState } from "react";
import * as signalR from "@microsoft/signalr";
import "./App.css";
import RobotArm from "./components/RobotArm";

const API_URL = "https://localhost:7191";

type Motor = "base" | "shoulder" | "elbow" | "gripper";

interface RobotState {
  base: number;
  shoulder: number;
  elbow: number;
  gripper: number;
}

const motors: { id: Motor; name: string }[] = [
  { id: "base", name: "Talapzat" },
  { id: "shoulder", name: "Váll" },
  { id: "elbow", name: "Könyök" },
  { id: "gripper", name: "Megfogó" },
];

const homePosition: RobotState = {
  base: 90,
  shoulder: 90,
  elbow: 90,
  gripper: 90,
};

function App() {
  const [angles, setAngles] = useState<RobotState>(homePosition);
  const [robotState, setRobotState] = useState<RobotState | null>(null);
  const [connected, setConnected] = useState(false);
  const [mqttConnected, setMqttConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let disposed = false;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/robot`)
      .withAutomaticReconnect()
      .build();

    connection.on("RobotStateUpdated", (state: RobotState) => {
      if (!disposed) setRobotState(state);
    });

    connection.onreconnecting(() => {
      if (!disposed) setConnected(false);
    });

    connection.onreconnected(() => {
      if (!disposed) {
        setConnected(true);
        void loadState();
      }
    });

    connection.onclose(() => {
      if (!disposed) setConnected(false);
    });

    async function loadState() {
      try {
        const response = await fetch(`${API_URL}/api/robot/state`);

        if (response.ok && !disposed) {
          const state: RobotState = await response.json();

          if (!disposed) setRobotState(state);
        }
      } catch {
        // The API is currently unavailable.
      }
    }

    async function checkStatus() {
      try {
        const response = await fetch(`${API_URL}/api/robot/status`);

        if (!response.ok) throw new Error();

        const status = await response.json();

        if (!disposed) setMqttConnected(status.mqttConnected);
      } catch {
        if (!disposed) setMqttConnected(false);
      }
    }

    async function startConnection() {
      try {
        await connection.start();

        if (!disposed) {
          setConnected(true);
          await loadState();
        }
      } catch {
        if (!disposed) setConnected(false);
      }
    }

    void startConnection();
    void checkStatus();

    const timer = window.setInterval(checkStatus, 3000);

    return () => {
      disposed = true;
      window.clearInterval(timer);
      void connection.stop().catch(() => {});
    };
  }, []);

  async function sendCommand(path: string, body?: object) {
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/api/robot/${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }

      setMessage("Command sent successfully.");
      return true;
    } catch (error) {
      setMessage(String(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function moveServo(motor: Motor) {
    return sendCommand("move", {
      motor,
      angle: angles[motor],
    });
  }

  async function moveHome() {
    if (await sendCommand("home")) {
      setAngles(homePosition);
    }
  }

  return (
    <main className="dashboard">
      <header>
        <div>
          <h1>SmartArm</h1>
          <p>Robotkéz mozgató</p>
        </div>

        <span className={mqttConnected ? "online" : "offline"}>
          {mqttConnected ? "MQTT connected" : "MQTT disconnected"}
        </span>
      </header>

      <div className="status-grid">
        <section className="panel">
          <p>MQTT Broker</p>
          <h2>{mqttConnected ? "Connected" : "Disconnected"}</h2>
        </section>

        <section className="panel">
          <p>SignalR Connection</p>
          <h2>{connected ? "Connected" : "Disconnected"}</h2>
        </section>
      </div>
<section className="panel">
  <h2>3D Vizualizáció</h2>

  <p>
    ESP32 telemetriai vizualizáció
  </p>

  <div className="robot-viewport">
    <RobotArm angles={robotState ?? homePosition} />
  </div>

  <p>
    {robotState
      ? "Displaying reported servo positions."
      : "Waiting for telemetry — showing home position."}
  </p>
</section>
      <section className="panel">
        <h2>Kézi kontrollálás</h2>

        {motors.map((motor) => (
          <div className="motor" key={motor.id}>
            <div className="motor-header">
              <strong>{motor.name}</strong>
              <span className="angle">{angles[motor.id]}°</span>
            </div>

            <div className="motor-control">
              <input
                type="range"
                min="0"
                max="180"
                value={angles[motor.id]}
                onChange={(event) =>
                  setAngles((previous) => ({
                    ...previous,
                    [motor.id]: Number(event.target.value),
                  }))
                }
              />

              <button
                disabled={!mqttConnected || busy}
                onClick={() => moveServo(motor.id)}
              >
                Apply
              </button>
            </div>

            <p>
              Reported angle: {robotState?.[motor.id] ?? "—"}°
            </p>
          </div>
        ))}

        <button
          className="home-button"
          disabled={!mqttConnected || busy}
          onClick={moveHome}
        >
          Return to home
        </button>

        {message && <p>{message}</p>}
      </section>

      <section className="panel">
        <h2>Telemetria</h2>

        <div className="telemetry-grid">
  {motors.map((motor) => (
    <div className="telemetry-item" key={motor.id}>
      <span>{motor.name}</span>
      <strong>
        {robotState ? `${robotState[motor.id]}°` : "—"}
      </strong>
    </div>
  ))}
</div>
      </section>
    </main>
  );
}

export default App;
