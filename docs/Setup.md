# Build your own Formica setup

[English home](../README.en.md) · [Deutsch](System.md) · [Controls](User-guide.md)

Want to see whether a new worker emerged overnight? Start with the report in your browser. For a kitchen display, add a second view that shows the latest confirmed state. If several devices need independent access to one colony, consider a shared server.

| What you want | Where to start | What to keep in mind |
| --- | --- | --- |
| A quick look | `npm run demo` and [open the demo](http://127.0.0.1:48974) | Stopping the demo discards its temporary colony. |
| A colony on one computer | `npm start` and [open the terrarium](http://127.0.0.1:4173) | Back up `data/` regularly. Formica catches up on missed minutes at the next start. |
| Another window on the same machine | A second view in the web client or a local dashboard | Read from the same server process so both views share one timeline. |
| A Linux computer, mini PC or NAS with Node.js | Adapt the paths and services in [deploy](../deploy) | Check write permissions, restart behavior and backups. There is no ready-made NAS package. |
| One colony across multiple devices | A private server with separate clients, as in the [original setup](User-guide.md#the-raspberry-pi-5-installation) | The Mac uses SSH and the iPhone uses a private Tailscale connection. Only the server writes the save. |

The default local server has no sign-in screen. Keep it on the default loopback address. Keep your running colony, credentials and personal configuration private.

## Three projects for your AI assistant

Give your coding assistant access to a working copy or fork. Paste the opening brief and choose one task. The simulation runs without an AI service.

> Read README.en.md and docs/Setup.md. Ask about my operating system, devices and when I want to check the colony. Explain the simplest setup that fits. Preserve real-time behavior. Use a test colony for all changes. Leave private files and my live server alone. Document how to start, test and roll back the changes. Run the relevant tests.

### 1 · A morning report for your laptop

> Add a compact “Since yesterday” view to the web client. Show new adult workers, water use and the most recently occupied brood chamber. Use recorded observations. Distinguish missing data from zero events, and show when the view last updated. Test a gap, a refill and a first visit.

**Check the result.** A refill should never make water consumption negative. On first use, the display should show the time span the data actually covers. Start with [web/report.js](../web/report.js), [web/analysis.js](../web/analysis.js) and [observations.js](../observations.js).

### 2 · An old tablet as a display

> Build a read-only view with the time, worker count, brood by stage and the next care alert. If the connection fails, keep the last reading and mark it offline. Plan private, authenticated access before connecting the tablet. Keep public ports closed. Develop on my computer with the demo first.

**Check the result.** The display should work without any care or colony creation commands. When contact is lost, the last reading must be clearly dated. On a tablet, 127.0.0.1 points to the tablet itself.

### 3 · Investigate a year of growth

> Compare the CSV files in docs/ with my own run of scripts/jahr.mjs. Make a separate copy of the script and change only the time between care checks. Keep the same starting time for the two test runs. Tell me when the brood counts, supplies and health first diverge.

**Check the result.** Only compare runs with identical starting conditions as a controlled experiment. The [published examples](Year.md) begin with different colonies. The report rounds some values.

## Read the data

Run `npm ci` and `npm run demo` in the project directory. In a second terminal, try this read-only request.

```sh
node -e "fetch('http://127.0.0.1:48974/api/state').then(r=>r.json()).then(s=>console.log(s.workers, s.stages, s.season.label))"
```

- `GET /api/state` includes `time` in Unix milliseconds, `workers`, `stages` in egg, larva, pupa order and `season.resting`. Check `started` first. Before the colony starts, the numbers are a preview.
- `GET /api/observations` returns `archive` and `archiveSaved`. The archive can be absent. Its `units` field explains the measurements. Simulation time continues to advance during reads.
- The web interface and native clients handle care actions. For analysis, use the two read endpoints or the report’s JSON export.

## Move to an existing computer

1. Test the local version in a fresh clone. Without `data/pi-host` or custom environment variables, it runs locally. Start a colony and stop the process before transferring files.
2. Back up `data/kolonie.json` and the matching `data/kolonie.json.observations.gz` together. The report export alone cannot restore the colony. Copy into an empty destination and never replace a live save.
3. Transfer the project and the copy. Adjust the user, directories and Node.js path in the service templates. The supplied systemd service expects a valid save and listens on a Unix socket. A browser cannot open that socket directly.
4. On the new host, run `curl --unix-socket /run/formica/server.sock http://localhost/api/state`. Compare the founding time and worker count. Then configure an SSH alias on the client and put that alias in `data/pi-host`. The native Mac client uses `pi5`.
5. Test restarts and recovery on a disposable copy. If anything goes wrong, stop the new process and return to one verified instance. [Original operations and backup notes in German](../Konzept/Dauerbetrieb.md)

## Apple clients

These apps are examples for a private server installation. The [browser version](../README.en.md) works independently. The Mac app requires macOS 14 or later and the SSH alias. `Apple/build-mac.command` creates `output/apps/mac/Formica.app`. The launcher in the project root expects an installed app in `~/Applications`.

For iOS 17 or later, open the Xcode project. Replace the example settings below with your own values in the ignored file `Apple/Local.xcconfig`. Use a host and port without a protocol or path.

```text
PRODUCT_BUNDLE_IDENTIFIER = org.example.myformica
DEVELOPMENT_TEAM = YOUR_TEAM
FORMICA_SERVER = your-private-host.example:12443
```

Set `FORMICA_OWNER` in `/etc/formica-app.env` on the server. The gateway relies on Tailscale Serve for identity verification. The iPhone needs access to a private HTTPS endpoint. Select your device in Xcode to install directly. The optional `Apple/install-iphone.command` script reads the device ID from `FORMICA_DEVICE` or `Apple/Device.local`. [Original setup and test notes in German](../Konzept/Apple-Apps.md)

A bundled renderer is in `Apple/Scene/`. The web client and both Apple apps share [the English translations](../web/en.js). After changing the translations or 3D sources, install the build tool with `npm install --prefix output/apps/tools --no-audit --no-fund esbuild@0.25.12` and run `node Apple/prepare.mjs`.
