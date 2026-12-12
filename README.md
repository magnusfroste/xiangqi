# Xiangqi

Xiangqi (象棋) är kinesiskt schack med en flod mitt på brädet, kanoner och ett palats för generalen. Lär dig de sju pjäserna och deras kinesiska tecken, spela mot Kotten på tre nivåer eller mot en kompis. Fungerar offline.

![Xiangqi](https://www.skolappar.org/images/9e6d38c17c305fc203c60af0224aa068.png)

**Spela:** https://xiangqi.skolappar.org · **På Skolappar:** [skolappar.org/app/xiangqi](https://www.skolappar.org/app/xiangqi) · öppen källkod (MIT)

## Läroplanen

Xiangqi är gjord efter svensk läroplan (Lgr22) men är ännu inte kopplad till ett visst centralt innehåll på Skolappar.

## Om Skolappar

Xiangqi är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Xiangqi körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Kör lokalt

Vanlig HTML, CSS och JavaScript utan byggsteg. Servera mappen med valfri webbserver:

```bash
python3 -m http.server 8080
```

Det finns också en `Dockerfile` för att köra appen i en container.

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

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
