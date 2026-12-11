# SmartArm – IoT robotkar-vezérlő rendszer

![ESP32](https://img.shields.io/badge/ESP32-IoT-00979D?style=flat-square)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-512BD4?style=flat-square)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![MQTT](https://img.shields.io/badge/MQTT-660066?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-3D-black?style=flat-square)

**Robotika II. – egyetemi beadandó projekt**

## Projektbemutatás

A SmartArm egy hálózaton keresztül vezérelhető, négy szervómotorral rendelkező robotkar szimulációja. A rendszer célja a mikrokontroller-alapú robotvezérlés, az IoT kommunikáció és a modern webes technológiák integrációjának bemutatása.

A robotkar vezérlése böngészőből történik. A felhasználó egyenként állíthatja be a szervómotorok kívánt szögét, miközben az ESP32 által visszaküldött állapotadatok egy interaktív háromdimenziós modellen is megjelennek. A hardver működését a Wokwi szimulációs környezet biztosítja, így fizikai alkatrészek nélkül is demonstrálható a rendszer.

## Főbb funkciók

- Négy szervómotor független vezérlése 0–180° közötti tartományban.
- Vezeték nélküli kommunikáció WiFi és MQTT protokoll segítségével.
- REST API alapú parancsküldés és állapotlekérdezés.
- Valós idejű állapotfrissítés SignalR használatával.
- Interaktív, körbeforgatható és nagyítható 3D robotkar-modell.
- Animált csuklómozgások az ESP32 által visszajelzett pozíciók alapján.
- Alaphelyzetbe történő visszaállítás.
- Magyar nyelvű webes kezelőfelület és telemetria.
- MQTT- és SignalR-kapcsolat állapotának kijelzése.

## Rendszerarchitektúra

```mermaid
flowchart LR
    UI[React kezelőfelület] -->|HTTP REST| API[ASP.NET Core API]
    API -->|MQTT parancs| B[MQTT broker]
    B -->|MQTT parancs| ESP[ESP32 / Wokwi]
    ESP --> S[Négy szervómotor]
    ESP -->|Állapot JSON| B
    B -->|Állapot JSON| API
    API -->|SignalR| UI
    UI --> V[Three.js 3D modell]
```

A frontend nem közvetlenül kommunikál a mikrokontrollerrel. Az ASP.NET Core backend közvetítő rétegként működik a webes felület és az MQTT broker között. Az ESP32 feldolgozza a beérkező parancsokat, beállítja a megfelelő szervómotort, majd közzéteszi a robotkar állapotát. A backend ezt SignalR segítségével továbbítja a csatlakozott webes klienseknek.

## Felhasznált technológiák

| Réteg | Technológia | Feladat |
|---|---|---|
| Mikrokontroller | ESP32, Arduino C++ | Szervómotorok vezérlése |
| Szimuláció | Wokwi | Virtuális hardverkörnyezet |
| Kommunikáció | WiFi, MQTT, PubSubClient | Kétirányú üzenetküldés |
| Backend | C#, ASP.NET Core, MQTTnet | REST API és MQTT integráció |
| Valós idejű adatátvitel | SignalR | Állapotfrissítések továbbítása |
| Frontend | React, TypeScript, Vite | Webes kezelőfelület |
| 3D megjelenítés | Three.js, React Three Fiber, Drei | Robotkar térbeli megjelenítése |

## Hardver és csatlakozások

A szimuláció egy ESP32 mikrokontrollerből és négy szervómotorból áll.

| Szervómotor | Belső azonosító | ESP32 GPIO | Funkció |
|---|---|---|---|
| Talapzat | `base` | GPIO 13 | Vízszintes elfordulás |
| Váll | `shoulder` | GPIO 14 | Felső kar mozgatása |
| Könyök | `elbow` | GPIO 25 | Alkar mozgatása |
| Megfogó | `gripper` | GPIO 26 | Megfogó nyitása és zárása |

A virtuális szervómotorok 5 V-os tápellátást és közös földelést kapnak. Fizikai megvalósítás esetén külön, megfelelően méretezett szervótáp szükséges.

## MQTT kommunikáció

A demonstráció nyilvános EMQX MQTT brokert használ (`broker.emqx.io`, TCP 1883). A projekt topic-előtagja `smartarm/8f72c19a`.

| Topic (az előtag után) | Irány | Tartalom |
|---|---|---|
| `/command/base` | Backend → ESP32 | Talapzat kívánt szöge |
| `/command/shoulder` | Backend → ESP32 | Váll kívánt szöge |
| `/command/elbow` | Backend → ESP32 | Könyök kívánt szöge |
| `/command/gripper` | Backend → ESP32 | Megfogó kívánt szöge |
| `/state` | ESP32 → Backend | Teljes robotkar-állapot JSON formátumban |

Példa állapotüzenetre:

```json
{
  "base": 90,
  "shoulder": 45,
  "elbow": 120,
  "gripper": 20
}
```

## REST API

| Metódus | Végpont | Funkció |
|---|---|---|
| GET | `/api/robot/status` | MQTT-kapcsolat és állapotadat elérhetősége |
| GET | `/api/robot/state` | Legutóbbi visszajelzett robotkar-állapot |
| POST | `/api/robot/move` | Egy szervómotor pozíciójának beállítása |
| POST | `/api/robot/home` | Visszaállítás alaphelyzetbe |

Példa mozgatási kérésre (`POST /api/robot/move`):

```json
{
  "motor": "shoulder",
  "angle": 45
}
```

A SignalR hub elérési útja `/hubs/robot`, az állapotfrissítési esemény neve `RobotStateUpdated`.

## 3D vizualizáció

A robotkar modellje Three.js geometriai primitívekből épül fel, külső 3D modell nélkül. A hierarchikus csuklószerkezet biztosítja, hogy egy szülőelem elfordulása a hozzá kapcsolódó elemekre is hatással legyen.

A megjelenítés nem közvetlenül a csúszkák értékeit követi, hanem az ESP32 által visszaküldött szervópozíciókat. A csuklók közötti vizuális átmenetek interpolációval történnek.

## Telepítés és futtatás

### Előfeltételek

- A backend projekt célkeretrendszerének megfelelő .NET SDK.
- Node.js és npm (a Vite verziójával kompatibilis kiadás).
- Visual Studio vagy Visual Studio Code (opcionális).
- Internetkapcsolat a Wokwi és a nyilvános MQTT broker eléréséhez.

### 1. ESP32 szimuláció

A [Wokwi](https://wokwi.com/) felületén ESP32 projekt indítható a projekt `sketch.ino`, `diagram.json` és `libraries.txt` fájljainak felhasználásával. A szükséges Arduino könyvtárak: `ESP32Servo` és `PubSubClient`.

A szimuláció elindítása után a mikrokontroller csatlakozik a `Wokwi-GUEST` WiFi hálózathoz, majd az MQTT brokerhez.

### 2. Backend

A repository gyökérkönyvtárából:

```bash
cd SmartArm.API
dotnet restore
dotnet run --launch-profile https
```

A fejlesztés során használt API-cím: `https://localhost:7191`. Eltérő port esetén a frontend API-konfigurációjának módosítása szükséges. A helyi HTTPS fejlesztői tanúsítvány szükség esetén a `dotnet dev-certs https --trust` paranccsal engedélyezhető.

### 3. Frontend

Külön terminálban, a repository gyökérkönyvtárából:

```bash
cd SmartArm.Client
npm ci
npm run dev
```

A kezelőfelület alapértelmezett címe: [http://localhost:5173](http://localhost:5173).

A teljes rendszer működéséhez a Wokwi szimulációnak, a backendnek és a frontendnek egyidejűleg futnia kell.

## Használat

1. A szimuláció, a backend és a frontend elindítása.
2. Az MQTT- és SignalR-kapcsolat állapotának ellenőrzése a kezelőfelületen.
3. A kívánt szervómotor szögének beállítása a csúszka segítségével.
4. A mozgatási parancs elküldése az alkalmazás gombbal.
5. A szimulált szervómozgás, a telemetria és a 3D modell ellenőrzése.
6. Szükség esetén visszaállítás alaphelyzetbe (mind a négy szervó 90°).

## Korlátozások és továbbfejlesztési lehetőségek

A projekt oktatási célú prototípus. Az állapotüzenetek a mikrokontroller által beállított szervószögeket tartalmazzák, nem független szenzorokkal mért mechanikai pozíciókat. A 3D modell szemléltető jellegű, nem tartalmaz fizikai ütközésvizsgálatot. A nyilvános, titkosítatlan MQTT kapcsolat nem alkalmas éles ipari vezérlésre.

Lehetséges további fejlesztések: menthető pozíciók, automatikus mozdulatsorok, inverz kinematika, fizikai hardverintegráció és hitelesített, titkosított kommunikáció.

## Összegzés

A SmartArm projekt egy egységes rendszerben kapcsolja össze a beágyazott programozást, a robotikai vezérlést, a hálózati kommunikációt és a háromdimenziós webes vizualizációt. A megvalósítás szemlélteti, hogyan integrálható egy mikrokontroller-alapú robotikai eszköz modern webes alkalmazásba.

---

**Készítette:** Dudás Dominik  
**Tantárgy:** Robotika II.  
**Év:** 2026
