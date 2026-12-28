# Kinwood · Gemensamma arbetsregler

Börja i [projektöversikten](PROJECT_STATUS.md). Den är Daniels ingång till vem som gör vad. Skriv status, beslut och rapporter på svenska. Spelets texter är på engelska.

## Ansvar

| Roll | Huvudansvar |
| --- | --- |
| Daniel | Bestämmer mål, prioriteringar, designval och publicering. Ordnar speltester med människor och mätningar på fysisk iPhone. |
| Claude Code | Huvudutvecklare. Driver projektplanering, speldesign, berättelse, programmering, felsökning, prestanda, testmiljö, automatiserade tester inklusive WebGL, dokumentation, Git och releaseförberedelser. |
| Codex | Teknisk specialist och oberoende granskare. Gör avgränsade kontroller och granskar större versioner inför release. Skiljer egna ändringar från oberoende granskning. |
| T3 Code | Samlar arbetsmappar och konversationer. Varje uppgift har en person eller agent som ansvarig. |

Daniel kan fördela arbetet annorlunda i ett enskilt uppdrag. Ett förslag, ett branchnamn eller en tidigare commit är inte belägg för att en agent arbetar just nu.

## När Codex behövs

Claude driver normalt uppgiften från plan till verifierad leverans. Riktmärket är 80–90 procent av arbetet för Claude och 10–20 procent för Codex. Det är en plan för ansvarsfördelningen och ingen garanti för kvotbesparing.

Koppla in Codex när något av följande gäller.

- Claude har gjort två olika, dokumenterade försök att lösa ett tekniskt problem och sitter fortfarande fast.
- En ändring berör sparsystem, arkitektur eller annan kritisk funktion.
- En större spelversion är redo för oberoende slutgranskning.
- Daniel ber om en andra bedömning eller ger Codex ett särskilt uppdrag.

Ange frågan, ändrade filer, version eller commit, gjorda försök och testresultat vid överlämning. Codex utgår från underlaget och gör riktade stickprov. Kör om hela sviten bara när ändringarna eller osäkerheten motiverar det. Versionskrav och CI gäller som tidigare.

## När du tar en uppgift

1. Läs [tavlan](PROJECT_STATUS.md), berörda [beslut](docs/DECISIONS.md) och [backloggpunkter](docs/BACKLOG.md). Vid speländringar gäller även design- och versionsreglerna i [CLAUDE.md](CLAUDE.md) och [DESIGN.md](docs/DESIGN.md).
2. Kontrollera branch, senaste commit och `git status --short --branch`. Bevara andras lokala ändringar. För en ren statusfråga räcker det att läsa och rapportera.
3. När Daniel gett ett uppdrag, uppdatera uppgiften till 🟢 Pågår. Ange datum, ansvarig, mål, berörda filer eller mappar och branch. Använd befintligt backloggnummer eller nästa lediga K-nummer för lokala uppgifter.
4. Om någon redan arbetar i samma filer, samordna ordningen eller arbeta separat. I olika arbetskopior syns bara det som har delats. Läs om tavlan innan du skriver och behåll andras uppdateringar.

## När arbetet lämnas över

- Uppdatera både raden under **Just nu** och uppgiftens status. Vid 🟡 Väntar eller 🔴 Blockerad, ange vad som saknas och vem som kan gå vidare. Vid 🔍 Granskas, ange granskare, vad som ska kontrolleras och var ändringarna finns.
- Flytta färdiga uppgifter till **Klart lokalt** med datum, ansvarig och belägg. Skilj på lokala ändringar, commit, push och publicering. Ange commit när den finns.
- Skriv nya beslut från Daniel i [beslutsloggen](docs/DECISIONS.md). Håll rekommendationer öppna tills Daniel valt. För in nya testresultat i [testrapporten](docs/TEST_REPORT.md) med datum, miljö, testad version, kommandon, avvikelser och eventuella omkörningar.
- Följ [testinstruktionerna](README.md#tests). Kör webbläsarkommandona ett i taget. Bevara resultat från misslyckade körningar även vid godkänd omkörning. Redovisa vad som inte testats. Automatiserade tester och mänskliga speltester redovisas var för sig.
- Vid en spelversion, följ [backloggens klartkriterier](docs/BACKLOG.md) och uppdatera versionsfiler, ändringslogg, backlogg och utvecklingslogg enligt [CLAUDE.md](CLAUDE.md). En ren statusuppdatering ändrar inte spelversionen.

## Rapport till Daniel

Använd följande fält i en kort rapport efter utfört arbete.

| Fält | Innehåll |
| --- | --- |
| Ansvarig och uppgift | Namn, ID, version och status |
| Ändrat | Resultat, berörda filer och eventuell påverkan på spelet |
| Kontrollerat | Tester, utfall, avvikelser och kvarstående osäkerhet |
| Git | Lokalt, committat, pushat eller publicerat |
| Nästa steg | Vem tar över, vad återstår och vad behöver Daniel besluta? |

För nya samtal i T3 används gärna **01 Projektledning**, **02 Spelutveckling** och **03 Testning och kvalitet** med Claude Code, samt **04 Teknisk specialist** och **05 Releasegranskning** med Codex. Lägg gärna till uppgiftens ID. Välj rätt agent när du öppnar samtalet. Rubriken styr inte agentvalet.
