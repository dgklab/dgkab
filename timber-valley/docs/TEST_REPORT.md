# Kinwood · Testrapport för 2.27.1

[Projektöversikt](../PROJECT_STATUS.md) · [Beslut](DECISIONS.md) · [Körinstruktioner](../README.md#tests)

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
