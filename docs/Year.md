# One year, two colonies

[English home](../README.en.md) · [Deutsch](Jahr.md) · [Illustrated handbook](../output/pdf/Formica-Handbook.pdf)

By February the warm-start colony has gained just seven workers. Yet the nest already holds 80 eggs, 48 larvae and 31 pupae. By the end of April it has 203 workers. If you want an early sign of growth, count the brood.

![The lower chambers in April](bilder/april.jpg)

## Starting conditions

**A · Warm start.** This run used a verified local copy saved on December 31, 2026 at 10:02 CET. The colony had 20 workers and two eggs. Its initial growth phase keeps the nest warm until June 1. The underlying save remains private.

**B · Winter start.** At 10:00 CET on the same date, `found()` creates a new colony with 20 workers, no brood and 95% body reserves. Its fixed starting time makes this example reproducible.

The [script](../scripts/jahr.mjs) uses the [same simulation rules](../simulation.js) in both runs. Every six hours, it checks the dish, water and nest moisture. It refills the food below 45% and water below 40%, and mists the nest below 62 moisture points. It adds no extra sugar drop or heath arena. The simulation then advances six hours in one-minute steps. Each row represents the first check on the last day of the month, using a fixed UTC+1 clock.

Brood columns show **eggs / larvae / pupae**. Worker counts exclude the queen.

| 2027 | A · Workers | A · Brood | B · Workers | B · Brood |
| --- | ---: | ---: | ---: | ---: |
| January | 20 | 54 / 15 / 0 | 20 | 0 / 0 / 0 |
| February | 27 | 80 / 48 / 31 | 20 | 0 / 0 / 0 |
| March | 99 | 75 / 48 / 66 | 20 | 0 / 0 / 0 |
| April | 203 | 66 / 48 / 60 | 20 | 0 / 0 / 0 |
| May | 298 | 70 / 43 / 59 | 17 | 29 / 0 / 0 |
| June | 382 | 71 / 50 / 56 | 16 | 76 / 31 / 19 |
| July | 463 | 73 / 43 / 69 | 60 | 76 / 43 / 63 |
| August | 548 | 42 / 54 / 62 | 159 | 40 / 46 / 62 |
| September | 584 | 0 / 95 / 0 | 219 | 0 / 85 / 0 |
| October | 548 | 0 / 95 / 0 | 214 | 0 / 85 / 0 |
| November | 516 | 0 / 95 / 0 | 203 | 0 / 85 / 0 |
| December | 475 | 0 / 95 / 0 | 193 | 0 / 85 / 0 |

## What happens in late summer?

The winter-start colony initially drops to 16 workers. Only in summer do new workers outnumber losses. In the warm-start colony, the script refills the dish 124 times between the July and August readings. That intensive care is an assumption of the simulation. During regular play you need to watch supplies yourself.

From August 10 onward, egg laying gradually slows. In September, larval growth pauses. The last eggs can still hatch and the last pupae can develop into adults. Both colonies are resting by the end of October, even though the calendar switches to winter rest in November.

![Pale groups of larvae remain in several chambers in September in the warm-start run](bilder/herbst.jpg)

By December the two colonies have 475 and 193 workers. Both have about 72% body reserves. The colony health score stays at 100% at every monthly check. Individual workers still reach the end of their lives.

## Run your own comparison

```sh
node scripts/jahr.mjs > winter-start.csv
node scripts/jahr.mjs "path/to/save-copy.json" > my-run.csv
```

The second command requires a valid Formica save. Use a copy and a new filename for your output. The script reads the save and simulates until the last day of the following year or until the colony dies out. It can take several minutes.

### CSV column guide

[Warm-start data](Aufbau.csv) · [Winter-start data](Winterstart.csv)

| Column | Meaning |
| --- | --- |
| Datum, Phase | Date and effective phase. Kolonieaufbau means initial growth, Frühling means spring, Sommer means summer, Herbst means autumn and Winterruhe means winter rest. |
| Ruhe | 1 if the colony is resting, 0 otherwise. |
| Arbeiterinnen, Eier, Larven, Puppen | Counts of workers, eggs, larvae and pupae, in that order. |
| Gesundheit, Reserven | Colony health and body reserves, rounded to whole percentages. |
| Grabgang1, Grabgang2 | Excavation progress for each tunnel from 0 to 144. |
| Futter, Wasser, Nest | Cumulative counts of food refills, water refills and misting actions since the start of the run. |

The handbook uses views from the warm-start run, the demo and labeled previews, with adjusted lighting and camera angles. The 3D performance tests covered up to 250 workers. The warm-start run exceeds this figure in May. Because the starting conditions and random sequences differ, we cannot attribute the gap between the curves solely to postponing winter rest.
