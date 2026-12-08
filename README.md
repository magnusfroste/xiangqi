# Xiangqi

Kinesiskt schack, *xiàngqí* (象棋), för åk 4–9: en lektion en regel i taget, spel mot Kotten på tre nivåer och
två spelare på samma skärm. Pjäserna visar de kinesiska tecknen med svenska namn under. Del av serien
**Världens spel** på skolappar.org.

- `index.html` – meny, ”Sju tecken att lära sig”, kortet ”Var kommer spelet ifrån?”, spelet (SVG).
- `motor.js` – regler och sökning, utan DOM (fungerar också i Node: `require('./motor.js'); XQ.Pos.start()`).
  Draggeneratorn är kontrollerad med perft från startställningen: 44, 1 920, 79 666, 3 290 240.
- `app.js` – brädet, lektionerna, Kotten, två spelare, testkroken `window.__xq`.
- `ursprung.js` + `style.css` – seriens ram, likadan i alla spel i serien.
- `kotten.js`, `kotten/`, `sma-ljud.js` – maskoten och de små ljuden (samma filer som i de andra apparna).
- `larare.html`, `sw.js`, `manifest.webmanifest`, `Dockerfile`, `deploy/nginx.conf`.

## Regler (så som appen spelar dem)

9 × 10 linjer, röd börjar. Generalen (帥/將) ett steg rakt i palatset; generalerna får inte se varandra längs en
tom linje. Rådgivaren (仕/士) ett steg snett i palatset. Elefanten (相/象) två steg snett, kan blockeras i
mitten, aldrig över floden. Hästen (馬) ett rakt + ett snett, blockeras på första steget. Vagnen (車) rakt hur
långt som helst. Kanonen (炮) som vagnen, men tar genom att hoppa över exakt en pjäs. Soldaten (兵/卒) ett steg
fram, efter floden också åt sidan.

Den som inte har något tillåtet drag förlorar (schack matt, och patt som i xiangqi). Förenkling: oavgjort vid
tre likadana ställningar eller 120 halvdrag utan slag; reglerna om evig schack/jakt är inte med.

## Kotten

Alfa-beta-sökning med enkel materialvärdering (vagn 90, kanon 45, häst 40, elefant/rådgivare 20, soldat 10,
mer efter floden) och slagsökning i löven.

| Nivå | Hur |
|---|---|
| Snäll | ser bara sitt eget drag (tar gärna en pjäs utan att se faran), lite slump – går att slå |
| Klurig | två halvdrag + slagsökning, lite slump |
| Mästare | iterativ fördjupning, knappt en sekund per drag |

## Testkrok

```js
__xq.start('kotten'|'tva', 'snall'|'klurig'|'mastare')
__xq.lesson(i)              // lektion 0–5
__xq.tap(r, c)              // tryck på punkt (rad 0 = svarts baklinje, rad 9 = röds)
__xq.move([r,c], [r,c])     // flytta som en person: tryck från, tryck till
__xq.legal()                // tillåtna drag för den som är på tur
__xq.best(depth, ms)        // motorns förslag för den som är på tur (för tester)
__xq.kotten()               // låt Kotten dra nu (Promise)
__xq.undo(), __xq.next()
__xq.state()                // { mode, level, turn, board, check, over, thinking, moves, lesson, text, errs }
```

## AI

Texten, lektionerna och Kottens regler skrevs med AI när spelet byggdes och ligger färdiga i appen. Kotten är
en liten sökalgoritm i webbläsaren – inget skickas till någon AI när barnet spelar, inget barns data lämnar
enheten och barnet kan därför aldrig få ett oväntat svar.

## Drift

Statisk sida, `Dockerfile` + `deploy/nginx.conf` (nginx på port 8080). Adress när den publiceras:
https://xiangqi.skolappar.org/
