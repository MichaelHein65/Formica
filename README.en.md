# Formica · A Year Underground

[Deutsch](README.md) · **English**

One queen and twenty workers move into your virtual woodland terrarium. You provide food and water. The ants choose their routes, move their brood and dig new chambers. A day in Formica lasts 24 hours.

[![What will these two eggs become? Watch the English trailer](docs/bilder/trailer-en.jpg)](https://github.com/MichaelHein65/Formica/raw/refs/heads/main/docs/Formica-en.mp4)

**[Watch the trailer · 44 seconds](https://github.com/MichaelHein65/Formica/raw/refs/heads/main/docs/Formica-en.mp4)** · **[Illustrated handbook · 14 pages](output/pdf/Formica-Handbook.pdf)** · **[Build your own setup with AI](docs/Setup.md)**

## Explore the nest

You need a computer with Node.js 18 or later, npm and a browser with WebGL 2. A Raspberry Pi is optional. The app is in German. The [English user guide](docs/User-guide.md) explains the controls using the names you’ll see on screen.

[Download the ZIP](https://github.com/MichaelHein65/Formica/archive/refs/heads/main.zip), extract it and start with `npm ci` in the project directory. If you have Git, run all four commands instead.

```sh
git clone https://github.com/MichaelHein65/Formica.git
cd Formica
npm ci
npm run demo
```

Open the **[demo colony](http://127.0.0.1:48974)**. It has two days of history, developing brood and a drop of sugar on the moss. Open **Bericht** (Report) to see your first readings. Press Ctrl+C in the terminal to stop the demo and discard its temporary data.

To **keep a colony**, run `npm start` in a fresh clone, open the **[local terrarium](http://127.0.0.1:4173)** and select **Kolonie gründen** (Start a colony). The save file and observation archive live in `data/`. When you restart your computer, Formica catches up on the time that passed. There’s no automatic feeding or watering.

![The web demo with the woodland tank, meadow and colony status](docs/bilder/start.jpg)

## Follow an egg

In the report, open **Vom Ei zur Sammlerin** (From egg to forager) and bookmark an egg. The camera will show you where it is. If a worker carries it away, the report records which chamber she chose. Once an adult emerges, you can follow her around the nest.

| Eggs | Larvae | Pupae |
| --- | --- | --- |
| ![Eggs on the chamber floor](docs/bilder/eier.jpg) | ![Workers tending larvae](docs/bilder/larve.jpg) | ![Cocoons in the pupal chamber](docs/bilder/puppen.jpg) |

- **Pflege** (Care) shows what’s running low. Compare the food dish with the supplies the foragers have already brought home.
- **Kammerklima** (Chamber climate) shows how moisture spreads after misting. Compare two chambers in the report.
- **Große Kolonie** (Large colony) opens a separate preview with 80 workers. Select **Ausbau mit 250 ansehen** (Preview expansion with 250 workers) to explore the heath.

![Expansion preview with woodland, meadow and heath tanks](docs/bilder/gesamt.jpg)

## Two possible years

We simulated 2027 minute by minute for two colonies. The first run starts from a copy saved on December 31, 2026 with two eggs and the first winter rest postponed. The second begins with a newly founded colony on the same day. These are **simulation results**. They cannot predict your colony’s growth or guide the care of live ants.

| Workers | Start | March | June | September | December |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Warm start](docs/Aufbau.csv) | 20 | 99 | 382 | 584 | 475 |
| [Winter start](docs/Winterstart.csv) | 20 | 20 | 16 | 219 | 193 |

By late September, the first colony has 95 larvae and no eggs or pupae. The larvae remain dormant through December while the worker count falls. The starting conditions and random events differ between runs. From May onward the warm-start colony exceeds the 250 workers used in the 3D performance tests.

| January in the warm nest | August around the queen | December at rest |
| --- | --- | --- |
| ![First lower chamber](docs/bilder/brut.jpg) | ![Workers around the queen](docs/bilder/august.jpg) | ![The queen and workers in winter](docs/bilder/dezember.jpg) |

[Monthly data, methods and CSV glossary](docs/Year.md) · [Time model and sources in German](Konzept/Zeitmodell.md) · [Behavior model in German](Konzept/Verhalten.md)

## Build your own system with AI

You might want to keep the colony on your laptop or turn an old tablet into a kitchen display. Give your AI coding assistant a working copy of the repository and describe the equipment you already have. Formica itself runs without an AI account.

> Read README.en.md and docs/Setup.md. Help me set up Formica on my device. Ask when and where I want to see the colony. Start with the demo, then build a view showing what changed since yesterday. Test it with a temporary colony and leave my real save file untouched.

[Local computers, mini PCs, NAS devices and private servers](docs/Setup.md) · [Controls and the original Raspberry Pi setup](docs/User-guide.md) · [More observation ideas in German](Konzept/Beobachtungen.md)

## Developer guide

| Area | Start here |
| --- | --- |
| Time and development | [simulation.js](simulation.js), [biology.js](biology.js), [seasons.js](seasons.js) |
| Behavior, climate and nutrition | [behaviour.js](behaviour.js), [climate.js](climate.js), [nutrition.js](nutrition.js) |
| Observations and reports | [observations.js](observations.js), [web/report.js](web/report.js) |
| 3D browser view | [web/scene.js](web/scene.js), [web/habitat.js](web/habitat.js) |
| Storage and server | [storage.js](storage.js), [server.js](server.js), [deploy](deploy) |
| Optional Apple clients | [Apple](Apple), [Local configuration](docs/Setup.md#apple-clients) |

`npm test` checks the simulation, server and storage. `npm run test:ui` and `npm run test:report` use installed Chrome and temporary saves. With the development dependencies installed, run `node scripts/handbook.mjs` to rebuild the English [HTML handbook](docs/Handbook.html) and PDF. The German edition uses `node scripts/handbuch.mjs`.

A fresh clone runs locally. If `data/pi-host` exists, the web server acts as an SSH client. For isolated tests set `FORMICA_SAVE` to a separate file and choose a different port. Keep the local service on the loopback address. Keep credentials, backups and device settings out of your repository.

## License and credits

The original source code is available under the [MIT License](LICENSE). Dependencies retain their own licenses, including [Three.js in the Apple bundle](Apple/Scene/THREE-LICENSE.txt). The code license does not separately license the images, video or music. The 3D footage comes from Formica. Imagegen produced the [concept art and textures](Konzept/Bildprompts.md). Sound generated the instrumental score for this trailer.
