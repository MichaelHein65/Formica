# Using Formica

[English home](../README.en.md) · [Deutsch](Bedienung.md) · [Illustrated handbook](../output/pdf/Formica-Handbook.pdf) · [Setup options](Setup.md)

Formica simulates a black garden ant colony (*Lasius niger*) in real time. A fresh clone runs locally. The last section describes the original installation, which shares one colony between a Mac and an iPhone.

## Switch languages

Open the **globe** menu at the top and select **English** or **Deutsch**. German is the default. On Mac and iPhone, **DE** or **EN** shows the current language. Each app remembers its own choice. The browser stores it per profile and site, so the demo and your permanent colony can use different languages.

You can switch while following a worker or reading a report. The camera, report selection and brood bookmark stay in place. Formica translates standard journal entries for display. Switching languages leaves the save file and exported JSON unchanged.

## Start with the demo

After installing dependencies with `npm ci`, run `npm run demo` or double-click [Formica Phase 2 ansehen.command](../Formica%20Phase%202%20ansehen.command) on a Mac. Open [port 48974](http://127.0.0.1:48974). The demo begins with two days of simulated history, including an initial egg, a sugar drop and a misting event. Time then advances in real time. Ctrl+C discards the temporary colony and leaves any permanent colony alone.

## Explore the terrarium

![The queen in the web client](bilder/en/kamera.jpg)

| Control (Deutsch · English) | What to do |
| --- | --- |
| Übersicht · Overview | See the two tanks connected by ramps and a clear tube. A new colony has a queen and 20 workers. |
| Königin · Queen, Rampen · Ramps, Futter · Food | Jump to a camera position in the same 3D scene. Drag to pan and scroll or pinch to zoom. Right-drag, Shift-drag or use the rotation button to orbit. Double-click to focus. Click the zoom indicator to reset. |
| Erkundung · Explore, Sammlerin folgen · Follow a forager | Pick a worker to watch. Under **Activity** you can choose a specific worker. **Scent trails** highlights marked routes. |
| Brutkammer · Brood chamber | Switch between **Eggs**, **Larvae** and **Pupae**. New eggs briefly stay by the queen. Workers reposition the brood as conditions change. |
| Brutpflege · Brood care | Follow a worker tending or carrying brood. The control becomes available when there’s something to see. [Larval feeding example](../Konzept/Brutpflege.jpg) |
| Große Kolonie · Large colony | Preview 80 workers and all three brood stages. Choose **Preview expansion with 250 workers** to see a third arena and two extra chambers. **Excavated soil at the nest entrance** shows the completed fan of soil. |
| Becken · Tanks | Check actual excavation progress and local moisture. Connect the heath arena after founding. To disconnect a busy route, select **Clear arena**, wait for returning workers, then select **Disconnect heath arena**. |

## Care for your colony

In a fresh clone, run `npm start` and open [port 4173](http://127.0.0.1:4173). Select **Start a colony** to keep your progress between sessions. A day lasts 24 hours, including time away from the computer. Formica does not automatically replenish supplies.

- **Care** lists alerts in order of urgency, consumption and estimated time remaining. Click a location to see it in the tank. Choose **Feed** for the food dish, **Refill** for the water dispenser or **Mist** for the nest.
- **Chamber climate** shows temperature, moisture and brood counts by room. Click a room to inspect it. Water spreads gradually after misting.
- **Food distribution** shows deliveries, meals for the queen and protein availability. Stored sugar and the queen’s fullness are separate readings.
- **Time and development** estimates average stage durations at the current temperature.
- **Journal** holds the latest 120 events. You can start again after a colony dies out. Confirming a new colony replaces the old journal.

## Read the report

![An egg chamber and the moisture history for two chambers](bilder/en/bericht.jpg)

**Report** covers changes since your last visible visit in this browser profile. The first visit shows up to 12 hours. Select **Refresh report** to refresh. Background status checks leave the visit marker alone.

1. In **Chamber history**, select any two rooms, choose a misting event and move the time slider. The lines show moisture points. Read temperature and occupancy at the selected time. Click a row to see that chamber today. Expand a transfer to examine the decision and the drop-off. **Export readings as JSON** exports observations with time limits and units.
2. In **From egg to forager**, select a clutch or tap an individual in the brood chamber. The star remembers your choice in this browser. After the adult emerges you can follow her.
3. Under **Care**, use **Sugar drop on the moss** to offer a second sugar source. Check **Foraging routes** for workers that switched sources.
4. Open **Annual comparison** to compare the calendar phase with actual rest, water use, reserves and occupied chambers. [Two simulated years side by side](Year.md)

## The Raspberry Pi 5 installation

The original Phase 2 installation went live on December 30, 2026. The Mac app and iPhone app read one colony. The iPhone needs an active Tailscale connection. The installed Mac app opens from Applications or via **Formica starten.command**. **Formica Browser.command** opens the browser alternative. If you see “Offline”, wait for reconnection and check the journal before repeating care.

In this setup `formica.service` starts at boot under user `pi` in `/home/pi/formica`. It updates `data/kolonie.json` every minute and after care. It catches up after interruptions and keeps running when the Mac is off. A timer saves a daily backup at 03:15 local time and retains seven daily saves. The connected Mac app stores a verified copy in `~/Library/Application Support/Formica/latest.json`. The browser client uses `data/backups/latest.json`.

The service listens on the private Unix socket `/run/formica/server.sock`. The Mac renders models and textures locally and uses SSH to run approved requests on the Pi. No port forwarding is required. A separate service checks the iPhone owner’s identity through private Tailscale access.

With the reference SSH alias configured, check the service and read the state from the Mac.

```sh
ssh pi5 'systemctl is-enabled formica && systemctl is-active formica'
ssh pi5 'curl -fsS --unix-socket /run/formica/server.sock http://localhost/api/state'
```

The ignored file `data/pi-host` holds the client’s SSH alias. It enables remote mode even with `npm start`. On a new Mac, configure SSH and recreate that file if you want remote mode. Keep any historical local save separate from the server’s current save. For isolated tests, set `FORMICA_SAVE` to a separate file and choose a different port. This disables Pi access for that test process.

## Model limits and tests

The 3D scene requires WebGL 2. Saving is independent of the camera. When upgrading an old save, Formica backs up the old file. A legacy active colony founded by a lone queen receives 20 workers once and a starter portion if the dish is empty.

Workers choose tasks and routes on a network. The renderer has been tested with up to 250 workers. Excavation follows two predefined paths and the heath uses one fixed connection. Free-form digging and arbitrary tank layouts are outside the current model.

Run `npm test` for model, backup and server checks. With development dependencies and Chrome installed, `npm run test:ui` uses a temporary save on port 48973 and `npm run test:report` uses a separate colony on port 48975.

The original technical notes are in German. See [operations and recovery](../Konzept/Dauerbetrieb.md), [Apple clients](../Konzept/Apple-Apps.md), [the Phase 2 migration](../Konzept/Phase-2-Umstellung.md), [time model](../Konzept/Zeitmodell.md) and [behavior](../Konzept/Verhalten.md).
