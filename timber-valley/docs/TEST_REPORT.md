# Kinwood · Testrapport

[Projektöversikt](../PROJECT_STATUS.md) · [Beslut](DECISIONS.md) · [Körinstruktioner](../README.md#tests)

## K-10

**2026-12-29 · Codex · Kinwood 2.27.6, bygge 163** · Windows, Node.js 24.15.0, Playwright 1.66.1, Chromium. Egna tester av startverktyget och protokollet på `claude/great-brown-tak600`. Spelet i `7266452` klarade [13 av 13 jobb på GitHub](https://github.com/dgklab/dgkab/actions/runs/52626525280) före K-10.

### Start och formulär

- `node --test tests/play-server.test.js` gav 6 av 6 godkända. Alla spelfiler tillgängliga, ingen åtkomst till utvecklingsfiler. Simulerad telefon fick spelet men inte protokollet. Ingen port öppnades på hemnätet.
- `node tools/play.mjs` från annan arbetsmapp gav spel och protokoll på localhost. En andra start fick meddelande om upptagen port. Port 8080 var stängd efteråt. Båda Windows-filerna provades i cmd.exe med simulerat nätverkskort, lyssningsanrop och webbläsaröppning.
- Separat bytekontroll på arbetskopian gav oförändrat innehåll i 258 spelfiler med gzip, från 3,56 MB till 1,33 MB överförd nyttolast. Det visar ingen uppmätt startvinst på iPhone.
- `npm.cmd run playtest` godkänt med påhittade svar. Protokoll från tidigare version, fem deltagare, eget prov, tidtagning, frågor efter två och tio minuter, dag två, export, rensning och nekad lagring eller kopiering. Kontroller i 320 × 568, 390 × 844, 667 × 375 och 1024 × 768.
- WebGL via den nya servern i Chromium, 390 × 844. Första försöket med SwiftShader fastnade när mitt test öppnade inställningarna bakom introduktionsbrevet. Vid omkörning med datorns grafikkort tryckte testet först på **Into the forest**, därefter på **Settings** och **Copy report**. Med båda automatiska kopieringssätten avstängda markerades texten. Protokollet läste alla tre intervall och bevarade rapporten efter omladdning. Första bild efter 2,5 s i denna körning. Det säger inget om Safari.

### Oberoende stickprov på världen

- `node --input-type=module -` med `generateTerrain`, `generateTrees` och `yardRoom` i värld 1–512. 176 062 träd, inga dubbla rutor, inga blockerade gårdsstigar och minst en fullvuxen tall inom nio rutor från starten. I 18 av 32 fall skilde sig en rå nyskapad värld från en laddad. Förklaringen var röjning när spelet startar. Jämförelse efter start bevarade id, art och position genom två omladdningar i samtliga 32 fall.
- `play(seed, 120)` i `tools/pacing.mjs` med de första åtta positiva multiplarna av 7919. Alla 31 mål och två ytterligare simulerade timmar i varje värld.
- Separata modellprov av version 2.27.4 från `e1af168` och aktuell version i minnet. 64 nystartade och fyra långt spelade världar behöll bland annat träd, byggnader, förråd, position och avklarade mål genom inläsning och omsparning.
- **Avvikelse för 175** · I ett utökat urval nådde Sölve inte middagen i värld 92466045 från 2.27.4. Sparning före och efter det misslyckade försöket laddades i 2.27.6. Sölve stannade kvar vid 35,5 / 60,5 under 3 000 simulerade sekunder. En helt ny värld med samma nummer i 2.27.6 fungerade. Även värld 405640739 fastnade i `play` med ”nobody came to supper” i båda versionerna. Överlämnat till Claude Code.

Ingen fysisk iPhone, verklig wifi-anslutning eller mänsklig testperson ingick. Speltest 147 återstår.

## 174

**2026-12-29 · Claude Code · Kinwood 2.27.6, bygge 163** · Windows, Node.js 24, Playwright och Chromium. Branch `claude/great-brown-tak600` med `afba798` som bas.

### Markeringar före det lagade taket

Uppställd scen på grafikkort i 320 × 568, 375 × 667 och 667 × 375, med normal och stor text (320 × 568 bara med stor text). Utfallet var detsamma i alla fem lägena.

| Samtidigt på skärmen | 2.27.5 | 2.27.6 |
| --- | --- | --- |
| Stugan hittad | Prick på boken, Photo som enda knapp | Inget av dem |
| Bänken byggd | Prick, Photo och nästa steg markerat | Bara nästa steg markerat |
| Craft öppnad | Prick, NEW, Photo och nästa steg | Bara nästa steg markerat |

Bilder av bänken byggd: [före](audit/174/bench-before.png), [efter](audit/174/bench-after.png), [efter, liggande med stor text](audit/174/bench-after-667-large.png). Craft på liten mobil med stor text: [bild](audit/174/craft-320-large.png). `clear` kontrollerar också att Photo i menyn öppnar kameran och att pricken, NEW och Photo kommer när taket är uppe.

### Kopiera rapporten utan https

Provat på en http-adress som webbläsaren inte räknar som säker, så att Clipboard API saknas.

- **2.27.5:** spelet sa ”Report copied” fast inget hade kopierats. Texten låg längre ner, utanför bild.
- **2.27.6:** äldre kopiering används. När även den stoppas ligger hela texten markerad direkt under knappen med uppmaningen ”Hold a finger on the text to copy it”. Markeringen ligger kvar när spelet uppdaterar panelen, och övriga inställningar går att trycka på. [Bild](audit/174/report-by-hand.png).
- **Kräver fysisk iPhone:** att Safari tillåter den äldre kopieringen och att textmarkeringen fungerar med fingret. Provet gjordes i Chromium.

### Lokala kontroller

| Kommando | Resultat |
| --- | --- |
| Node-tester | 639 av 639 godkända, inga överhoppade. `tests/play-server.test.js` hör till K-10 och ingår inte. |
| `npm run pacing 12345` | Mål 18 efter 10 simulerade minuter, oförändrat. |
| `REPEAT=2 npm run newcomer` | Godkänt. 1 027 / 1 002 / 1 142 ord, identiska omgångar. |
| `ALL=1 REPEAT=2 npm run newcomer` | Godkänt. 25,5 / 26,3 / 29,2 minuter, identiska omgångar. |
| `clear`, `restless`, `lived`, `title` | Godkända. |
| `a11y`, stående och liggande | Godkända. |
| `budget`, `sound` | Godkända. Startvyn 137 av 160 ritanrop. |

Webbläsarkommandona kördes ett i taget, Node-testerna delvis samtidigt.

### Avvikelser

- **Överlappning upptäckt i bilderna.** Ett litet fyndkort låg ovanpå ett meddelande, och två pixlar in över målet. Fanns även i 2.27.5. Rättad före kontrollserien.
- **Den nya rapportkontrollen föll först** på fyra skärmar eftersom bildtagningen tog bort meddelandet innan det lästes. Ordningen i testet är rättad.

### 173 på GitHub

Alla 13 jobb passerade för `afba798` i [körning 52618980647](https://github.com/dgklab/dgkab/actions/runs/52618980647).

**Avgränsning** · Egna kontroller av Claude Code. Ingen oberoende granskning, ingen fysisk iPhone och inget speltest med människor.

## 173

**2026-12-29 · Claude Code · Kinwood 2.27.5, bygge 162** · Windows, Node.js 24, Playwright och Chromium. Lokalt på `claude/great-brown-tak600` med `7d38de8` som bas. Inte pushat och därför inte testat på GitHub.

Fem observationer från Daniels eget speltest i Safari på iPhone. Speltest 147 är ett annat test och återstår.

### 1. Starten

**Jämnare på datorn, inte bekräftat på iPhone.** Väntan från tryck till dalen och ojämnheten efteråt har olika orsaker. Mätt med nya `npm run startup` på riktigt grafikkort (AMD, 390 × 844), en körning per ruta.

| | 2.27.4 | 2.27.5 | 2.27.4, processor ÷6 | 2.27.5, processor ÷6 |
| --- | ---: | ---: | ---: | ---: |
| Titelskärmen klar | 5,1 s | 5,1 s | 9,0 s | 9,2 s |
| Tryck till dalen | 2,5 s | 2,4 s | 2,8 s | 2,6 s |
| Tryck till första rörelse | 2,8 s | 2,5 s | 3,4 s | 2,9 s |
| Längsta bildruta, 0–5 s | 283 ms | 100 ms | 483 ms | 217 ms |
| Längsta bildruta, 5–10 s | 150 ms | 50 ms | 267 ms | 100 ms |
| Bildrutor över 50 ms, 0–10 s | 5 | 1 | 22 | 8 |
| Nya grafikprogram, 0–10 s | 7 | 0 | 7 | 0 |
| Panelbilder ritade, 0–10 s | 22 | 1 | 20 | 1 |

- **Väntan efter trycket** är här nästan helt titelskärmens inzoomning på cirka 2,5 sekunder. Den är oförändrad. Därefter följer en kameraåkning på cirka 6 sekunder som ett tryck avbryter.
- **Hacken efteråt** kom av grafikprogram som skapades första gången de behövdes och av 45 panelbilder som ritades 3–17 sekunder in i spelet. Programmen görs nu klara före titelskärmen. Bara bilder som en panel faktiskt kan visa ritas, från nionde sekunden och när skärmen inte har rörts på 0,7 sekunder.
- **Kvar:** fem nya program skapas efter tio sekunder. Längsta bildrutan då var 18 ms, eller 100 ms med långsam processor.
- **Begränsning:** Safari skapar grafikprogram på ett annat sätt och en telefon har mindre minne och kan bli varm. Processorbromsen efterliknar ingen iPhone.

**Så kontrollerar Daniel på iPhone:** starta en ny värld, spela i drygt en minut och öppna Settings › Speed on this device › Copy report. Raderna `start`, `made ready` och `second 0–10`, `10–30`, `30–60` visar väntan, bildrutor per sekund och stopp över 0,1 sekund. När inget händer ritar spelet färre bilder för att spara batteri, så cirka 30 bilder per sekund i sista raden är väntat.

### 2. Snåren

`clear` trycker på mitten, toppen och två sidor av alla fyra snåren, på fyra skärmar och i två textstorlekar, med ett annat mål aktivt. Alla 128 provpunkter och 32 riktiga tryck träffade. Kortet säger fortfarande bara att något ligger under. [Före](audit/173/yard-before-375.png) och efter: [stående](audit/173/yard-after-375.png), [liggande](audit/173/yard-after-667.png).

### 3. Delmålen i målkortet

Ett steg per rad. Bock för klart, fylld punkt och fet stil för nu, tom ring för kommande. `clear` kontrollerar raderna, att markeringarna skiljer sig utan färg och att knapparna går att trycka på. Bilder: [stående](audit/173/steps-375.png), [liggande med stor text](audit/173/steps-667-large.png). Det stängda kortet och materiallistorna är oförändrade.

### 4. Träden

| Startvärde | Inom 9 rutor från start | Inom 11 rutor från stugan | Skapade träd i världen |
| --- | --- | --- | --- |
| 12345 | 15 → 12 | 47 → 24 | 320 → 320 |
| 777 | 24 → 12 | 47 → 28 | 381 → 381 |

Samma arter och åldrar, jämfört träd för träd med 2.27.4 i sex världar. När spelet börjar är det ett träd färre än förut i båda världarna (316 mot 317 och 378 mot 379), eftersom spelet även tidigare röjer några träd vid start. Sparade världar laddas med varje träd på sin plats. Vindens frön följer samma avstånd kring gården, men bara i världar med Embers gård.

### 5. Sambanden

Stigar i gräset binder ihop platserna kring stugan. Vid placering visar små ljus rutorna som enligt `data/neighbours.js` är tillräckligt nära, med texten ”It helps closer to the workbench” eller ”Within reach of the workbench”. Bilder: [ljusen](audit/173/place-away-375.png), [liggande](audit/173/place-away-667.png), [stenarna](audit/173/stones-375.png). Att spelaren förstår sambanden bättre kan bara människor visa.

### Lokala kontroller

| Kommando | Resultat |
| --- | --- |
| `npm test` | 635 av 635 godkända, inga överhoppade. |
| `npm run pacing 12345` | Mål 18 efter 10 simulerade minuter. Genomspelningen tog 21 minuter. |
| `REPEAT=2 npm run newcomer` | Godkänt efter rättning. 1 027 / 1 002 / 1 142 ord, identiska omgångar. |
| `ALL=1 REPEAT=2 npm run newcomer` | Godkänt efter rättning. 25,5 / 26,3 / 29,2 minuter, identiska omgångar. |
| `ALL=1`, värld 12, `LUCK=1` och `6` | Godkända. 27,8 och 28,5 minuter. |
| `clear`, `restless`, `lived`, `title` | Godkända. |
| `a11y`, stående och liggande | Godkända. |
| `budget`, `sound` | Godkända. Startvyn 134 av 160 ritanrop. |

Webbläsarkommandona kördes ett i taget, `npm test` delvis samtidigt. `budget`, `sound`, stående `a11y` och `LUCK=1` och `6` kördes före den sista rättningen, som bara gäller knappradens bredd på låga, liggande skärmar.

### Avvikelser och omkörningar

- **Tre Node-tester föll först.** Två räknade Embers gamla stigar som nya och skiljer nu på dem. `soak` med startvärde 404 fick aldrig frågan om ett stort bygge. Med andra slumptal gick det i samma värld i sex av åtta körningar, och i 60 nya världar fanns alltid plats. Testet kräver nu bygget bara om frågan har kommit upp.
- **Placeringen kraschade** vid första bildprovet på grund av en namnkrock. Node-testerna fångade den inte. Rättad före kontrollerna nedan.
- **`clear` kördes om.** De nya kontrollerna stoppade tre gånger på en testscen utan knappar. Nästa körning gav fyra fel på snåren eftersom testet mätte medan kameran rörde sig. Testet väntar nu tills bilden står still, och två delkörningar i rad blev godkända.
- **Nybörjartestet fastnade** i värld 777 på 667 × 375, både i det korta och det långa testet. Kortet vid husets stenar täckte Craft när raden hade sex knappar. Felet fanns redan i 2.27.4, men testets väg gick inte dit. Raden är nu lika bred med sex knappar som med fem. `clear` kontrollerar det.
- **En Node-körning avbröts** när skalet stängdes och kördes om i sin helhet.

**Avgränsning** · Egna kontroller av Claude Code. Ingen oberoende granskning, ingen fysisk iPhone och inget nytt speltest med människor.

## 172

**2026-12-28 · Claude Code · Kinwood 2.27.4, bygge 161** · Windows, Node.js 24, Playwright och Chromium med SwiftShader. Branch `claude/great-brown-tak600` med `06cd822` som bas.

**Den instängda grannen kommer till bordet.** Värld 12 klarar alla 31 mål i de tre slumpvägar där den tidigare fastnade vid `g_supper`.

| `ALL=1 SIZE=820x1180`, startvärde 12 | Före | Efter |
| --- | --- | --- |
| `LUCK=0` | Fastnade, 39,4 min | Alla 31 mål, 25,3 min |
| `LUCK=1` | Fastnade, 39,6 min | Alla 31 mål, 33,4 min |
| `LUCK=6` | Fastnade, 38,9 min | Alla 31 mål, 25,1 min |

Tiderna är simulerade minuter. Det förvalda långtestet använder åter `LUCK=0` på alla skärmar, så CI kör nu fallet som tidigare fastnade. Valet av `LUCK=2` i [K-09](#k-09) gäller inte längre.

### GitHub

**Godkänt på Linux.** Testad commit är `e1af16850d26bbf10fc9ebba71a0e1b64aba5015`. Alla 13 jobb passerade i [körning 52401652046](https://github.com/dgklab/dgkab/actions/runs/52401652046) vid första försöket. Där ingår `ALL=1` på alla tre skärmarna, med `LUCK=0`. Senare commits med enbart dokumentation ingår inte i det testade underlaget.

### Regressionstest

`tests/supper.test.js` stänger in Isa med träd när bordet är framme, med en respektive tre fria rutor kvar. Båda testen föll på den gamla koden eftersom Isa aldrig kom, och passerar nu. De kontrollerar också att Isa bara går genom trädrutor och att träden står kvar. Ett tredje test visar att en granne med fri väg inte tränger sig, och att andra hinder fortfarande stoppar.

### Lokala kontroller

| Kommando | Resultat |
| --- | --- |
| `npm test` | 629 av 629 godkända, inga överhoppade. |
| `ALL=1 REPEAT=2 npm run newcomer` | Godkänt. 21,5 / 26,9 / 25,3 minuter, identiska omgångar. Mobiltiderna är desamma som med `LUCK=0` före rättningen. |
| `REPEAT=2 npm run newcomer` | Godkänt. 1 044 / 1 019 / 1 128 ord, oförändrat. |
| `budget`, `sound`, `restless`, `lived`, `title` | Godkända. Startvyn 144 av 160 ritanrop. |
| `a11y`, stående och liggande | Godkända. |
| `clear` | Underkänt första gången, godkänt efter rättning av testet. Se nedan. |

Webbläsarkommandona kördes ett i taget. `npm test` kördes delvis samtidigt med `LUCK=0`.

### Avvikelse i `clear`

Första körningen föll i 667 × 375 med stor text: `the card of the stones hides most of what it takes`. Kortets höjd följer måletiketten och räknas om en bildruta efter att en panel stängts. Med panelen öppen är värdet 230 px och efteråt 157 px. Kortet underkänns från 215 px, och bara i stor text. Felet kom inte tillbaka i nya körningar, heller inte under last. Förklaringen bygger därför på de uppmätta värdena. Testet väntar nu två bildrutor före mätningen, som måletiketten redan gör sedan [K-03](#k-03). Kravet är oförändrat. Hela `clear` passerade därefter på fyra skärmar i två textstorlekar.

### Bilder

Uppställd scen i värld 12 med fyra tillagda träd runt Isa. Isa mellan stammarna: [stående](audit/172/between-375.png), [liggande](audit/172/between-667.png). Isa och Tobben vid bordet: [stående](audit/172/table-375.png), [liggande](audit/172/table-667.png).

**Avgränsning** · Egna kontroller av Claude Code. Ingen oberoende granskning, ingen fysisk iPhone och inga speltester med människor.

## K-09

**2026-12-28 · Claude Code · Kinwood 2.27.3, bygge 160** · Windows, Node.js 24, Playwright och Chromium med SwiftShader. Lokal arbetskopia på `claude/great-brown-tak600` med `afcfede` som bas. Spelets filer är oförändrade.

**Långtestet är upprepningsbart.** `ALL=1 REPEAT=3` nådde alla 31 mål i nio av nio genomspelningar. Omgång 2 och 3 var identiska med omgång 1 på varje skärm. **Stoppet vid kvällsmaten är ett spelfel** som finns kvar i spelet.

| Skärm | Startvärde | Omgång 1 / 2 / 3, simulerade minuter | Alla mål | Samma förlopp |
| --- | ---: | --- | --- | --- |
| 375 × 667 | 12345 | 21,7 / 21,7 / 21,7 | 3 av 3 | Ja |
| 667 × 375 | 777 | 23,6 / 23,6 / 23,6 | 3 av 3 | Ja |
| 820 × 1180 | 12 | 31,9 / 31,9 / 31,9 | 3 av 3 | Ja |

### Mätmetod

- `ALL=1` använder samma testklocka som [K-06](#k-06), med 50 ms per steg och fast slump. CSS-övergångar är avstängda i det fasta läget. Eftersom sidan inte ritar bildrutor under spelet kontrollerar klockan själv storleksändringar i gränssnittet två gånger per simulerad sekund.
- Jämförelsen omfattar varje mål och tryck med tidpunkt och position, samt dygnstid, spelarens plats och antal träd vid varje nytt mål. Första avvikelsen skrivs ut som `DIFF` och underkänner körningen. Ord räknas inte i långtestet.
- `LUCK=n` ger samma värld med annan, upprepningsbar slump. `VARIED=1` ger verklig slump och klocka, nu även med `ALL=1`.
- **Standardvalet i långtestet är `LUCK=2` på alla skärmar.** Det är den första slumpväg där alla tre når målen. Valet gör att standardtestet och CI inte fångar spelfelet nedan. Mål, ledtrådar och tidsgränser är oförändrade.

### Stoppet vid kvällsmaten hos Ember

- **Reproduktion** · `ALL=1 LUCK=0 SIZE=820x1180 npm run newcomer -- 12` stannar vid `g_supper` efter 39,4 minuter, samma mål och tid som i GitHub-loggen. Tar cirka en minut.
- **Orsak** · Grannen Isa når bara en ruta (`LUCK=0` och `6`, ruta 8,31) eller tre rutor (`LUCK=1`, ruta 7,30) eftersom träd och huset stänger vägen. Tobben sätter sig vid bordet men Isa kommer aldrig, och kortet säger kväll efter kväll att någon är på väg.
- **Kontroll utan webbläsare** · I spelmodellen kom båda gästerna första kvällen när Isa kunde gå fritt. Med tre träd runt Isa blev måltiden inte av på fyra kvällar. När ett av träden fälldes kom båda första kvällen.
- **Förekomst** · Med `LUCK` 0–6 fastnade startvärde 12 i tre av sju genomspelningar. De två mobilvärldarna klarade 14 av 14. Det säger inget om hur ofta riktiga spelare drabbas. En spelare som fäller rätt träd kommer vidare, men inget i spelet talar om det.
- **GitHub-körningen** · Samma mål, skärm och tid talar starkt för samma orsak. Loggen visar inte var grannen stod, så just den körningen är inte bevisad.
- **Förslag** · Låt grannar tränga sig mellan stammarna när ingen annan väg finns, som spelaren och Tobben redan kan. Se [backlogg 172](BACKLOG.md). Ingen ändring är gjord i spelet.

### Rättat i testspelaren

Med fast slump stannade 375 × 667 först vid `g_yard`. Efter ”Show me” kan en stilla stund göra knapparna otryckbara, så att målkortet blev kvar öppet över platsen. Testspelaren fäller nu ihop ett öppet kort före nästa steg. Ändringen gäller även det varierade långtestet. Vid `STUCK` skrivs också ut vilka grannar som är instängda och hur många rutor de når.

### Övriga körningar

| Kommando | Resultat |
| --- | --- |
| CI:s tre kommandon med `ALL=1 HIST=1 SIZE=…` och startvärde | Godkända. Samma speltider som i tabellen ovan. |
| `REPEAT=3 npm run newcomer` | Godkänt. 1 044 / 1 019 / 1 128 ord, samma som i [K-07](#k-07). Synlighetskontrollen passerade. |
| `VARIED=1 npm run newcomer` | Godkänt. 873 / 859 / 980 ord. |
| `ALL=1 VARIED=1 npm run newcomer` | Godkänt. Alla 31 mål på tre skärmar efter 22,1 / 27,1 / 30,9 simulerade minuter. |
| Negativ kontroll med annan slump i omgång 2 | Underkänd som avsett. `DIFF` vid händelse 16, där antalet träd skilde med ett. |
| `VARIED=1` tillsammans med `REPEAT=2` eller `LUCK=3` | Avvisas med felmeddelande. |
| `npm test` | 626 av 626 godkända, inga överhoppade. |

Webbläsarkommandona kördes ett i taget, med ett undantag. `npm test` kördes delvis samtidigt med `LUCK=1` och negativkontrollen. Efter trippelkörningen ändrades bara diagnosraden för `STUCK`. CI-kommandona kördes med slutversionen. Under arbetet kördes även tillfälliga diagnosversioner av testet, som är borttagna.

**Avgränsning** · Egna kontroller av Claude Code på Windows. Det nya långtestet är inte kört på GitHub eller Linux, och upprepningsbarheten är inte visad mellan olika datorer. Ingen oberoende granskning, ingen fysisk iPhone och inga speltester med människor.

## K-03

**2026-12-28 · Claude Code · Kinwood 2.27.3, bygge 160** · GitHub Actions, `ubuntu-latest`, Node.js 22, Playwright med Chromium och SwiftShader. Branch `claude/great-brown-tak600`.

**Godkänt på Linux.** Testad commit är `c38c58227875ff44586b14faac5558cb76e40cba`. Alla 13 jobb passerade i [körning 52274643833](https://github.com/dgklab/dgkab/actions/runs/52274643833). Spelets filer är desamma som i `012224b`. Senare commits med enbart dokumentation ingår inte i det testade underlaget.

| Commit | Körning | Resultat |
| --- | --- | --- |
| `75cabef` | [52264808796](https://github.com/dgklab/dgkab/actions/runs/52264808796) | Underkänd. `ALL=1 npm run newcomer` föll efter 194 sekunder. De sex kontrollerna före var godkända. `restless`, `lived`, `clear` och `title` hoppades över. |
| `d8aa7b8` | [52273329109](https://github.com/dgklab/dgkab/actions/runs/52273329109) | Underkänd. 12 av 13 jobb godkända. `clear` föll. |
| `c38c582` | [52274643833](https://github.com/dgklab/dgkab/actions/runs/52274643833) | Godkänd. 13 av 13 jobb. |

### Ändringar i testmiljön

- **GitHub-flödet** (`d8aa7b8`) · Kontrollerna körs parallellt på egna maskiner i stället för i följd. Ett fel stoppar inte de övriga, och slutet av loggen visas på körningens sida. Kommandon, startvärden, skärmar och gränser är desamma. Skärmarna i `ALL=1` körs nu var för sig. Tidigare delade de på en maskin.
- **`clear`** (`c38c582`) · I 667 × 375 med stor text rapporterades måletiketten som dold när Plant öppnades. Panelen gör namnbrickan högre och etiketten flyttas ned vid nästa bildruta. Testet hann mäta dessförinnan. Samma överlappning återskapades lokalt vid mätning direkt efter öppnandet och var borta två bildrutor senare. Testet väntar nu två bildrutor före mätningen. Kraven är oförändrade. Lokalt godkändes `ONLY=667x375` i båda textstorlekarna.

### Kvarstående osäkerhet

**Rättelse i K-09, 2026-12-28** · Den samordnande agenten i T3 har läst loggen för `75cabef` via GitHub-integrationen och lämnat ett utdrag till Claude Code. Surfplattan (820 × 1180, startvärde 12) fastnade vid `g_supper` efter 39,4 simulerade minuter. Båda mobilskärmarna klarade samma körning. Samma stopp är återskapat och utrett i [K-09](#k-09). Efter `75cabef` passerade alla tre skärmarna i två GitHub-körningar. Lokalt på Windows passerade fem av fem avslutade genomspelningar. En sjätte (820 × 1180, startvärde 12) avbröts av bevakningens tidsgräns på 30 minuter och saknar resultat.

Även `51260ac` och `104e0a0` föll i `clear` på GitHub. De loggarna har inte lästs, så det är inte bekräftat att orsaken var densamma.

**Avgränsning** · Egna kontroller av Claude Code. Ingen oberoende granskning, inga mätningar på fysisk iPhone och inga speltester med människor.

## K-07

**27–28 december 2026 · Codex · Kinwood 2.27.3, bygge 160** · Windows, Node.js 24.15.0, npm 11.12.1, Playwright 1.66.1, Chromium 161.0.8219.4 och SwiftShader. Lokal arbetskopia på `claude/great-brown-tak600` med `104e0a0` som bas och tidigare lokala ändringar inklusive K-06.

### Kontroller under textarbetet

| Kommando | Resultat |
| --- | --- |
| `node tools/offline.mjs` | 257 filer, bygge 160. |
| `npm run pacing -- 12345` | Modellen nådde stugan efter 10 simulerade minuter och sista målet efter 22 minuter. |
| `npm run sound` | Godkänt. Ljudbalans inom 4,5 dB för arbete och 4,0 dB för belöningar. Gränsen är 6 dB. |
| `npm run budget` | Alla åtta scener godkända. Startvyn hade 144 av 160 ritanrop och festscenen 238 av 250 med cirka 368 000 av 380 000 trianglar. |

Ovanstående mätningar gäller spelmekanik, ljud och grafik under arbetet med K-07. Textkontrollen utgår från [K-06](#k-06) med samma inställningar, skärmar, startvärden och gränser.

### Vägen till stugan

Claude kortade de engelska texterna och gjorde egna kodkontroller. Codex granskade ändringarna, justerade bland annat tipset om arbetstid, behöll Embers ursprungliga anteckning om eken och körde testerna. I tillgänglighetstestet hämtas två exempel nu från spelets egna texter för arbetsuppdrag och timmerbeställningar.

Första kontrollen med `LINES=1 npm run newcomer` gav 1 037, 1 018 och 1 127 ord före slutredigeringen. Därefter kördes `REPEAT=3 LINES=1 npm run newcomer`. Alla nio spelvägar nådde stugan. För varje skärm stämde mål, tryck och räknade texter överens i samtliga tre omgångar. Varje rad avser samma startvärde och skärm som i K-06.

| Skärm | Startvärde | Ord K-06 | Ord K-07 | Gräns | Marginal | Första minuten | Kort att stänga |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 375 × 667 | 12345 | 1 179 | 1 044 | 1 060 | 16 | 268 | 1 |
| 667 × 375 | 777 | 1 160 | 1 019 | 1 060 | 41 | 261 | 1 |
| 820 × 1180 | 12 | 1 265 | 1 128 | 1 200 | 72 | 271 | 2 |

Gränserna är fortsatt 450 ord första minuten och fyra kort att stänga. På stående mobil behövdes liksom i K-06 ett nytt försök för att få den glömda verkstaden i bild. Stugan nåddes efter 8,3 simulerade minuter på stående mobil och 8,1 på övriga skärmar. Resultaten gäller synliga ord längs dessa spelvägar. De säger inget om hur mycket spelare läser eller förstår.

### Bildkontroll

Codex tog bilder i en separat Playwright-körning av `tools/newcomer.mjs` med extra rendering och skärmdumpar i minnet. Den körningen gav en annan väg på stående mobil (8,1 minuter, 996 ord). Den ingår inte i jämförelsen. På båda skärmarna syns besparingen, byggnadens namn och materialkraven. I stående läge täcker arbetsbänkens kort delvis en tillfällig resursnotis. Ingen layout ändrades i K-07.

| Motiv | Stående mobil | Liggande mobil |
| --- | --- | --- |
| Arbetsbänk på gamla stenar | [375 × 667](audit/k-07/375-stone.png) | [667 × 375](audit/k-07/667-stone.png) |
| Vedställets effekt på arbetstiden | [375 × 667](audit/k-07/375-rack.png) | [667 × 375](audit/k-07/667-rack.png) |
| Material till stugan | [375 × 667](audit/k-07/375-cabin.png) | [667 × 375](audit/k-07/667-cabin.png) |

### Övriga tester och omkörningar

Den 27 december godkändes `npm test` med 626 av 626 tester och inga överhoppade. Både `npm run a11y` och `SIDEWAYS=1 npm run a11y` godkändes. `npm run restless` klarade fyra världar och `npm run lived` tre, inklusive sparning och återladdning.

I `VARIED=1 LINES=1 npm run newcomer` nådde liggande mobil stugan med 955 ord på 255 sekunder. Stående mobil och surfplatta avbröts vid tidsgränsen på 300 sekunder under stugmålet, efter 6,5 respektive 6,7 simulerade minuter. Den 28 december kördes de om separat med samma gränser och inställningar plus `SIZE=375x667` och `-- 12345` respektive `SIZE=820x1180` och `-- 12`. Båda godkändes med 843 ord på 38 sekunder respektive 985 ord på 73 sekunder. Slumpen och tidpunkterna för meddelanden varierar i det här läget.

| Kontroll | Första körningen 27 december | Omkörning 28 december |
| --- | --- | --- |
| `npm run title` | Alla tre delarna nådde 90 sekunders väntetid vid sidladdning, namnformuläret eller första instruktionen. | `ONLY=story`, `ONLY=sizes` och `ONLY=way` kördes separat. Samtliga 59 kontroller godkändes. |
| `npm run clear` | Sidinläsningen överskred 90 sekunder. | Godkänt med `ONLY` satt till i tur och ordning `375x667`, `390x844`, `667x375` och `820x1180`. Både 100 och 130 procent textstorlek för varje skärm. |
| `ALL=1 npm run newcomer` | Körningen avbröts. Loggen innehöll bara starten, inget resultat. | Alla 31 mål nåddes med `ALL=1` per skärm. `SIZE=375x667 npm run newcomer -- 12345` tog 21,9 simulerade minuter, `SIZE=667x375 npm run newcomer -- 777` tog 27,7 och `SIZE=820x1180 npm run newcomer -- 12` tog 31,1. |

Omkörningarna gjordes med färre samtidiga spelvärldar per kommando. Inga tidsgränser ändrades. Orsaken till tidsfelen är inte fastställd.

I de långa genomspelningarna fick testspelaren ibland försöka igen när målknappar som ”Show me” inte gick att trycka på. På alla tre skärmarna saknade ett tryck på silverwood omedelbar effekt. På mobil förekom väntan på ledtrådar vid de sista uppdragen. Ingen spelväg fastnade permanent. Det långa testet mäter inte ordantal.

**Avgränsning** · Lokala kontroller av Codex, inklusive egna textjusteringar. Ingen ytterligare oberoende granskning av slutversionen. Modelltesterna omfattar äldre sparformat. Inga nya GitHub-körningar, mätningar på fysisk iPhone eller speltester med människor. [Speltest 147](playtest/index.html) återstår.

## K-06

**2026-12-27 · Codex · Kinwood 2.27.2, bygge 159** · Windows, Node.js 24.15.0, npm 11.12.1, Playwright 1.66.1, Chromium 161.0.8219.4 och SwiftShader. Lokal arbetskopia på `claude/great-brown-tak600` med `104e0a0` som bas och K-05 kvar lokalt.

**Upprepningen är godkänd. Standardtestet överskrider ordgränsen på alla tre skärmar.** Tre separata serier med tre omgångar vardera gav identiska textloggar för varje skärm. Alla 27 genomspelningar nådde stugan. Inom varje serie jämförde testet också mål, tryck, positioner och tidpunkter. Alla tre serier avslutades med kod 1 på grund av ordantalet.

| Skärm | Startvärde | Ord i omgång 1 / 2 / 3 | Gräns | Över | Första minuten | Kort att stänga |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| 375 × 667 | 12345 | 1 179 / 1 179 / 1 179 | 1 060 | 119 | 293 | 1 |
| 667 × 375 | 777 | 1 160 / 1 160 / 1 160 | 1 060 | 100 | 286 | 1 |
| 820 × 1180 | 12 | 1 265 / 1 265 / 1 265 | 1 200 | 65 | 302 | 2 |

Gränserna på 450 ord första minuten och fyra kort klarades. Vid 375 × 667 fick spelaren försöka igen för att få den glömda verkstaden i bild. Varje skärm har sitt eget startvärde. Skillnader mellan skärmar kan därför bero på både spelväg och layout.

### Underlag för Daniel och Claude

[Alla räknade texter per skärm](audit/k-06/texter.md). Summorna har kontrollerats mot samtliga 27 genomspelningar i de tre serierna. Speltext och gränser är oförändrade. Mätmetoden har ändrats sedan K-01, så skillnaden i ordantal visar inte att mer text har lagts till.

Jag föreslår att först se över återkommande instruktioner. [Tipset om vedstället](../src/data/neighbours.js#L12) bidrar med 24 ord, [meddelandet om två brev](../src/ui/ui.js#L253) med 20 och [tipset om husritningar](../src/ui/ui.js#L274) med 13 på alla tre skärmar. Det är sammanlagt 57 ord, vilket inte räcker för att klara någon av gränserna ens om allt tas bort. Två ytterligare exempel är [verkstaden bredvid sågen](../src/data/neighbours.js#L14) med 21 ord på båda mobilerna och [instruktionen om ett tryck på trädet](../src/ui/ui.js#L295) med 20 ord på liggande mobil och surfplatta. Kontrollera efter varje ändring vilka texter som då visas.

### Metod och körningar

[Nybörjartestet](../tools/newcomer.mjs) använder i det korta standardläget [en testklocka](../tools/newcomer-page.mjs) med 50 ms per bildsteg. Slump, bildsteg, fördröjda händelser och ljudets schemaläggning följer samma förlopp. CSS-övergångar och animationer är avstängda i detta läge. Vid avvikelse anges första skilda händelsen. Testet rapporterar `FAIL` för en avslutad spelväg med underkänt resultat och `STUCK` för en ofullständig spelväg.

Ett ord räknas vid första mätningen där dess mittpunkt syns på skärmen och innanför alla klippande ytor. Testet kontrollerar även vad som ligger över texten vid den punkten. Redan räknade ord i samma normaliserade text räknas inte igen vid rullning. Det är en uppskattning av synlighet vid mättillfällena, inte en mätning av faktisk läsning.

```powershell
cmd.exe /c "set REPEAT=3&& set LINES=1&& npm run newcomer"
cmd.exe /c "set VARIED=1&& set LINES=1&& npm run newcomer"
```

**Övriga kontroller** · `npm test` godkändes med 626 av 626 tester och inga överhoppade. Den sista körningen med `VARIED=1` och `LINES=1` godkändes med 1 044 / 1 034 / 1 176 ord i tabellens skärmordning. Alla tre nådde stugan och både målet och broknappens namn registrerades. Båda korta lägena använder färdigvisade paneler. Det varierade läget använder vanlig slump och verklig tid för meddelanden. Resultatet gäller dessa tre spelvägar. Det ersätter inte standardtestet som även körs i [GitHub-flödet](../../.github/workflows/timber-valley.yml).

**Avgränsning** · Lokala egenkontroller av Codex. Ingen ny körning av `ALL=1`, övriga webbläsarsviter eller GitHub under K-06. Inga nya mänskliga speltester, mätningar på fysisk iPhone eller oberoende granskningar.

### Avvikelser under arbetet

- Första provet med `LINES=1` gav 1 055 / 1 042 / 1 155 ord i tabellens skärmordning. Den godkända körningen var missvisande. Förstorade tryckytor på knappar gjorde att synliga texter som ”Build a Footbridge” missades. Efter korrigering gav ett diagnostiskt prov 1 178 / 1 168 / 1 294 ord och underkänt.
- Den första trippelkörningen med aktiv kontroll av passiva etiketter gav 1 133 / 1 131 / 1 127 ord på stående mobil. Första skillnaden kom vid händelse 299 kring ”First seen Roe Deer”. Övriga skärmar gav 1 160 respektive 1 265 ord i alla omgångar. Ljudmotorn använder slump vid schemaläggning av musik. När även ljudklockan följde testtiden blev de två efterföljande serierna stabila.
- [Synlighetstestet](../tools/newcomer-visibility.mjs) hade först en felplacerad kontrolltext till höger som faktiskt syntes. När den placerades utanför panelen passerade kontrollen. Den täcker alla fyra kanter, dold och täckt text, en knapp med förstorad tryckyta, passiva etiketter, radbrytning och upprepad rullning.
- Första försöket med `VARIED=1` gav missvisande låga 404 / 477 / 442 ord. Paneler som höll på att tonas in missades. Båda mätlägena använder nu samma färdigvisade paneler och kontrollen omfattar även fördröjd intoning. Den tredje fasta serien bekräftade samma resultat efter ändringen.
- Efter ändringen avbröts ett varierat försök före stugan. Loggen visar över 5 100 sekunders förfluten tid i varje vy vid sessionsavbrottet, vilket överstiger gränsen på 300 sekunder. Dessa ofullständiga resultat är inte jämförbara. Vid omkörningen ovan klarades samma tidsgräns på 216–229 sekunder.

## K-01

**2026-12-27 · Codex · Kinwood 2.27.2, bygge 159** · Windows, Node.js 24.15.0, npm 11.12.1, Playwright 1.66.1, Chromium 161.0.8219.4 och SwiftShader. Lokal arbetskopia på `claude/great-brown-tak600` med `104e0a0` som bas och K-05 kvar lokalt.

**Samma karta gav olika texter.** Alla nio vanliga genomspelningar nådde stugan. Fem överskred ordgränsen. Alla tre kommandon avslutades med kod 1. Loggens `STUCK` avsåg i dessa fall ordantalet. Ingen vy överskred gränsen på 450 ord första minuten eller fyra kort att stänga.

| Skärm | Startvärde | A | B | C | Gräns | Rader som varierade |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 375 × 667 | 12345 | **1 079** | **1 087** | **1 087** | 1 060 | 32 |
| 667 × 375 | 777 | 1 035 | **1 102** | **1 092** | 1 060 | 41 |
| 820 × 1180 | 12 | 1 149 | 1 107 | 1 147 | 1 200 | 30 |

A är [omkörningen med textlogg i K-05](#k-05). B och C är två nya omgångar med samma kommando, en i taget. Den tidigare körningen utan textlogg ligger kvar under K-05 och ingår inte i jämförelsen. Jämför inom varje rad eftersom olika skärmar använder olika startvärden.

```powershell
cmd.exe /c "set LINES=1&& npm run newcomer"
```

### Vad ändrades mellan körningarna?

- **Liggande mobil** · Mellan A och B tillkom 18 rader med 131 ord och 14 rader med 64 ord försvann. Det gav 67 fler ord. Två texter på vardera 24 ord var [tipset om vedstället](../src/data/neighbours.js#L12) och [anteckningen om den gamla eken](../src/data/notebook.js#L9). [Trähästens fråga](../src/ui/ui.js#L843) ändrades beroende på vilka träslag spelaren kunde välja.
- **Stående mobil** · B och C landade båda på 1 087 ord. Vardera hade 12 egna textrader med sammanlagt 62 ord som saknades i den andra. C innehöll bland annat anteckningen om eken och ett fynd med beskrivningen ”Tiny swirling eyes…”.
- **Bron** · ”Build a Footbridge” i målet och ”Footbridge” i byggpanelen räknades vardera en gång i samtliga nio loggar. De förklarar ingen av skillnaderna mellan A, B och C.

[Samtliga varierande texter per skärm och körning](audit/k-01/ordskillnader.md). Summan av gemensamma och varierande ord stämdes av mot varje logg.

### Varför räcker inte samma startvärde?

[Spelet](../src/core/game.js#L63) använder startvärdet för terrängen men blandar in `Date.now()` i slumpgeneratorn för händelser. [Utbytet från träd](../src/systems/forest.js#L73) varierar därmed, bland annat mängden stockar, kåda och frön. Det kan ändra spelarens väg och vilka kort och fynd som visas.

[Nybörjartestet](../tools/newcomer.mjs#L52) räknar varje unikt textstycke första gången det upptäcks, efter att siffror och viss interpunktion tagits bort. Det mäter även tillfälliga meddelanden. Spelet stegas fram i simulerad tid medan vissa paneler och meddelanden följer verklig tid. Panelkontrollen jämför med neder- och högerkanten och kan även räkna text som rullats ut ovanför panelens synliga del. Hur många ord detta påverkar har inte mätts.

### Kontrollförsök med fast slumpstart

Tre nya spelomgångar i 375 × 667 med startvärde 12345 gav **1 072**, 1 044 och 1 049 ord. Samtliga nådde stugan. Försöket avslutades med kod 1 eftersom första resultatet låg över gränsen. 25 textrader varierade. Bland dem fanns texten vid den gamla eken och två rader om sågning av björk och ek. Tiden vid bron varierade redan mellan 2,5 och 2,7 simulerade minuter.

Metod för D–F i [radjämförelsen](audit/k-01/ordskillnader.md) · En separat Node-körning i minnet med samma test och argument som `SIZE=375x667 LINES=1 node tools/newcomer.mjs 12345 12345 12345`. Före sidladdningen ersatte Playwright via `page.route` enbart `mulberry32((state.seed ^ Date.now()) >>> 0)` med `mulberry32(state.seed >>> 0)` i webbläsarens svar för `src/core/game.js`. En ersättning bekräftades per sida. Ingen projektfil ändrades för försöket. Övriga klockor, `Math.random()` och webbläsarens animationer behölls. Kommandot utan ersättningen är ett vanligt test.

**Slutsats** · En fast start för spelets slumpgenerator räcker inte för att avgöra om en ändring ökat textmängden. Vi har bekräftat variation i både spelväg och texturval. Hur mycket varje tidskälla, slumpval och synlighetskontroll bidrar är fortfarande öppet.

### Rekommendation till Daniel · K-06

1. Inför ett upprepningsbart test i testmiljön. Styr spelhändelsernas slump och testklockan, vänta på färdiga paneler och logga mål, tryck och nya texter. Jämför det första steget där två körningar skiljer sig.
2. Kontrollera textrader mot synlig del av skärmen och rullbara paneler på alla fyra sidor. Prova särskilt rader ovanför panelens överkant. Behåll även ett separat test med varierande spelvägar.
3. Behåll dagens gränser. Kontrollera först att tre körningar per skärm ger samma textlista och ordantal. Om den upprepningsbara vägen fortfarande blir för lång, ge Daniel och Claude de konkreta raderna att bedöma innan någon speltext kortas.

Förslaget är inte genomfört. K-01 omfattar egna automatiserade kontroller och analys. Inget mänskligt speltest, ingen fysisk iPhone, ingen oberoende granskning och ingen ny körning av övriga testsviter.

## K-05

**2026-12-27 · Codex · 2.27.2, bygge 159** · Lokal arbetskopia på `claude/great-brown-tak600` med `104e0a0` som bas. Windows, Node.js 24.15.0, npm 11.12.1, Playwright 1.66.1, Chromium 161.0.8219.4 och SwiftShader.

### Före rättningarna

- `ONLY=way` med `npm run title` mot 2.27.1 fångade [fynd 1](audit/k-02/index.html#04-mal). Ringens vänsterkant hamnade på −46 px i 375 × 667 och −51 px i 320 × 568. I den mindre vyn nådde ringen också ner till kortet.
- `ONLY=667x375` med `npm run clear` fångade [fynd 2](audit/k-02/index.html#5-bridge) före knappändringen. Knappen saknade namnet vid både 100 och 130 %. Vid en upprepning saknades även markeringen för ekbalkar vid 100 %.

### Omkörningar och bilder

- Under första bildkörningen med `npm run clear` och `OUT` registrerades sju avvikelser. Fem gällde saknade markeringar för bron eller ekbalkar och två gällde broknappen. Vid stor text visade bilden fliken Structures markerad medan en annan flik fortfarande var öppen. Vid normal text syntes hela namnet trots underkänt mått. Testet väntar nu på att spelet har uppdaterat ledtråden efter det förberedda målbytet. Det mäter textradernas plats i knappen separat från den utökade tryckytan.
- `npm run title` med `OUT` kontrollerar att ringen följer stugan, ryms i bilden och går fri från kortet. Alla fem lägen passerade med samma kort öppet. [667 × 375](audit/k-05/ring-667x375.png) → [375 × 667](audit/k-05/ring-375x667.png) → 667 × 375 → [568 × 320](audit/k-05/ring-568x320.png) → [320 × 568](audit/k-05/ring-320x568.png).

### Lokala kontroller av bygge 159

| Kommando | Resultat |
| --- | --- |
| `node tools/offline.mjs` och `npm test` | 257 filer i offlinebygget. 626 av 626 tester godkända, inga överhoppade. |
| `npm run title` | Godkänt, inklusive de fem lägena ovan, ”Show me”, sparade världar och återgång till spelet. |
| `npm run clear` | Omkörning utan `OUT` godkänd i alla åtta kombinationer av skärm och textstorlek. Både bron och ekbalkarna markerades. Hela ”Build Footbridge” syntes i 667 × 375 vid 100 och 130 %. |
| `npm run a11y` med och utan `SIDEWAYS=1` | Godkänt i båda riktningarna med 130 % text. |
| `npm run pacing -- 12345` | Simuleringen nådde mål 18 efter 10 minuter och sista målet efter 22 minuter. |
| `npm run budget` | Alla åtta scener godkända. Startvyn hade 138 av 160 ritanrop. Festscenen hade 237 av 250 ritanrop och cirka 366 000 av 380 000 trianglar. |
| `npm run sound` | Godkänt. |
| `npm run restless` och `npm run lived` | Godkänt i fyra startlägen och tre redan spelade världar med sparning och återläsning. |
| `npm run newcomer` | Underkänt på ordantalet i två mobilvyer. Vid omkörning med `LINES=1` överskred en vy gränsen. Samtliga tre spelare nådde stugan båda gångerna. |
| `npm run newcomer` med `ALL=1` | Godkänt. Alla 31 mål nåddes med startvärdena 12345, 777 och 12. Vissa tryck behövde upprepas. Den här varianten mäter inte ordgränsen. |
| `npm run clear` med `ONLY=667x375` och `OUT` | Godkänd separat bildkörning. [Normal text](audit/k-05/5-bridge-667x375.png) och [130 %](audit/k-05/5-bridge-667x375-large.png). Codex kontrollerade även bilderna visuellt. |

### Ordantal för 2.27.2

| Skärm | Startvärde | Första körningen | Omkörning med `LINES=1` | Gräns |
| --- | --- | --- | --- | --- |
| 375 × 667 | 12345 | **1 108** | **1 079** | 1 060 |
| 667 × 375 | 777 | **1 063** | 1 035 | 1 060 |
| 820 × 1180 | 12 | 1 110 | 1 149 | 1 200 |

Testspelaren fick upprepa vissa tryck. Samma skärmar och startvärden gav [varierande ordantal i 2.27.1](#ordantal). Vid omkörningen räknades ”Footbridge” en gång i byggpanelen i varje vy. Den nya knapptexten är dold i stående läge, där överskridandet kvarstod. För 375 × 667 minskade antalet ord utanför kort och paneler från 450 till 419, medan byggpanelen gick från 63 till 69. Orsaken till variationen återstår att utreda i K-01. Ingen gräns har ändrats.

Alla resultat för K-05 är lokala egenkontroller av Codex. GitHub och en oberoende granskare har inte verifierat bygge 159.

### Mänskligt speltest för K-05

Inga nya försök med människor eller fysisk iPhone. Bilder och automatiska mått visar vad som syns. Hur snabbt spelare förstår nästa steg återstår att observera i [speltest 147](BACKLOG.md).

## 2.27.1 · Windows-anpassning

**2026-12-27 · Codex · Windows**

Körningarna utgick från `51260ac` på `claude/great-brown-tak600`. Testverktygen checkades sedan in i `b2acf5a`. Node.js 24.15.0, npm 11.12.1, Playwright 1.66.1, Chromium 161.0.8219.4 och SwiftShader.

**626 av 626 Node-tester godkända.** Alla tio webbläsarkörningar i [CI-konfigurationen](../../.github/workflows/timber-valley.yml) har passerat lokalt minst en gång. Resultaten kommer från flera körningar under Windows-anpassningen. Det korta nybörjartestet gav varierande resultat.

## Resultat

| Kommando eller variant | Utfall | Observation |
| --- | --- | --- |
| `npm test` | ✅ Godkänt | 625 befintliga tester och ett nytt [test av startsidan och versionsmärkta filer](../tests/test-server.test.js). Inga överhoppade. |
| `npm run budget` | ✅ Godkänt | Alla åtta scener klarade gränserna. Festscenen hade 235 av 250 ritanrop och cirka 366 000 av 380 000 trianglar. |
| `npm run sound` | ✅ Godkänt | Effekter, musik, övergångar, bakgrundsljud och ljudbalans inom gränserna. |
| `npm run a11y` | ✅ Godkänt | Stående mobilvy, 375 × 667, textstorlek 130 %. |
| `npm run a11y` med `SIDEWAYS=1` | ✅ Godkänt | Liggande mobilvy, 667 × 375, textstorlek 130 %. |
| `npm run newcomer` | ⚠️ Varierande | Alla tre nådde stugan. Två mobilvyer överskred ordgränsen i en körning. [Se mätningarna](#ordantal). |
| `npm run newcomer` med `ALL=1` | ✅ Godkänt | Alla 31 mål nåddes i tre världar. Loggen visar några fördröjda ledtrådar och tryck som behövde upprepas. |
| `npm run restless` | ✅ Godkänt | Fyra startlägen med slumpmässiga tryck och kontroll av återläsning. |
| `npm run lived` | ✅ Godkänt | Tre redan spelade världar. Kommandot fungerar med flaggan `--lived` i Windows. |
| `npm run clear` | ✅ Godkänt vid omkörning | Fyra skärmstorlekar i två textstorlekar. |
| `npm run title` | ✅ Godkänt efter justering | Startskärm, namnval, flera världar, import, kopiering och sparande i två fönster. |

## Ordantal

Två fullföljda körningar av det korta nybörjartestet. Den andra hade detaljerad loggning med `LINES=1`. Samma startvärden och gränser användes i båda.

| Skärm | Startvärde | Första körningen | Med textlogg | Högst tillåtet |
| --- | ---: | ---: | ---: | ---: |
| 375 × 667 | 12345 | **1 132** | 1 058 | 1 060 |
| 667 × 375 | 777 | **1 074** | 1 040 | 1 060 |
| 820 × 1180 | 12 | 1 094 | 1 150 | 1 200 |

I den stående mobilvyn återstod två ord till gränsen vid den godkända körningen. Orsaken till variationen är öppen. **K-01** föreslår att jämföra vilka texter som visas vid upprepade körningar med samma inställningar, särskilt i informationskorten. Gränsvärdena är oförändrade.

## Avvikelser och avgränsningar

- Den tidigare servern gav HTTP 404 på `/` i Windows. Den gemensamma [testservern](../tools/test-server.mjs) löser katalogadresser innan Windows gör om snedstrecken. Det ordinarie budgettestet gick sedan igenom.
- Spelstarten överskred först 30 sekunder i nybörjartestet. Vid överlappande körningar nådde även `clear` och nybörjartestet tidsgränser. [Startkontrollen](../tools/test-browser.mjs) kontrollerar nu HTTP-svar och väntar upp till 90 sekunder på världen. Kör ett webbläsarkommando i taget.
- Namnförslaget hann ändras medan Playwright skrev i fältet. [Startskärmstestet](../tools/title.mjs) väntar nu in namnbytet. Den separata kontrollen av inmatning under animationen finns kvar.
- Linux med Node.js 22 och GitHub Actions återstår att verifiera för dessa ändringar. Inga slutsatser om fysisk iPhone, verklig bildfrekvens eller mänskliga spelupplevelser dras av de här körningarna.

## K-02

**Visuell granskning · Codex · 2026-12-27 · Kinwood 2.27.1 · Windows · `104e0a0`**

[Bildrapport med 66 bilder och fyra prioriterade fynd](audit/k-02/index.html). Bilderna är hämtade från två olika världar. Inga ändringar gjordes i spelet.

### Manuell granskning av Codex

- T3:s webbläsare med iPhone SE som storleksprofil. Fem bildpar från en ny värld, Tall Timber, från namnval till första målet och ”Show me”.
- [Fynd 1](audit/k-02/index.html#04-mal) · Öppna första målkortet liggande. Vrid till stående medan kortet är öppet. I 667 × 375 var ringens vänsterkant på x = 143. I 375 × 667 var den på x = −46 vid två växlingar i samma spelomgång. Bredden var 168 CSS-pixlar. ”Show me” fungerade. [GoalCard](../src/ui/goalCard.js) väljer kameraförskjutning när kortet skapas. Kontrollera hur kameran räknas om vid ändrad höjd.
- [Fynd 2](audit/k-02/index.html#5-bridge) · I liggande läge med både normal och stor text syns byggknappen i det markerade kortet men dess rubrik och bild har rullat ut ur synfältet. Målet till vänster namnger bron. [Gränssnittet](../src/ui/ui.js) prioriterar knappen i höga kort och [clear](../tools/clear.mjs) tillåter det. Testa framöver att även byggnadens namn syns intill knappen.
- **Avgränsning** · Förhandsvisningen behövde ett nytt försök för att byta skärmstorlek. En extra bild efter ”Show me” kunde inte sparas när den automatiska godkännandekontrollen nådde sin användningsgräns. De fem bildparen fanns redan sparade.

### Automatiserade kontroller

| Kommando i PowerShell | Resultat |
| --- | --- |
| `$env:ONLY='375x667'; npm run clear` med `OUT` satt till en tillfällig bildmapp | Godkänt vid 100 och 130 %. 28 bilder. |
| `$env:ONLY='667x375'; npm run clear` med samma `OUT` | 28 bilder. Slutstatusen försvann vid sessionsbytet. Omkörning utan `OUT` godkänd vid båda textstorlekarna. |

Playwright och Chromium med SwiftShader. [Bildtestet](../tools/clear.mjs) sätter upp 14 vyer med startvärde 12345, minskad rörelse och förberedda mål. Det döljer tillfälliga meddelanden före bilden. De här vyerna visar enskilda moment, inte en sammanhängande genomspelning.

En separat lokal Playwright-kontroll av rapporten öppnade samtliga 66 bilder och provade navigering samt länkar till fynd vid bredderna 320, 375, 667, 768, 1024 och 1440. Inget horisontellt spill. Den första kontrollen antog fel startbild för bakåtknappen. När startbilden valdes uttryckligen passerade kontrollen.

### Mänskligt speltest

Inga nya försök med människor eller fysisk iPhone. Vid [speltest 147](BACKLOG.md) föreslår jag att Daniel observerar om spelaren upptäcker att namnet går att ändra och kan säga vilket material som behövs härnäst vid husgrunden. De två frågorna gäller fynd 3 och 4.
