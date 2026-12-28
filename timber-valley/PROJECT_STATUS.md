# Kinwood · Vem gör vad?

**2.27.3 · Bygge 160 verifierat på GitHub · Uppdaterad 2026-12-28 av Claude Code**

Arbetsbranch [claude/great-brown-tak600](https://github.com/dgklab/dgkab/tree/claude/great-brown-tak600/timber-valley). Spelet i bygge 160 finns i `012224b` och är pushat. Testad commit är `c38c582`. Ingen merge eller release är gjord.

**Nytt för Daniel** · K-03 är klar. Alla 13 kontroller är [godkända på Linux](docs/TEST_REPORT.md#k-03). Ett tidigare fel i genomspelningen av alla mål har inte återkommit men saknar förklaring. [Speltestet med fem personer](docs/playtest/index.html) återstår inför beslut om 2.28.

## Just nu

| Vem | Senast rapporterat | Nästa steg |
| --- | --- | --- |
| 🟣 Daniel · spelägare | Speltestet på två dagar saknar rapporterade resultat. | Se vad spelarna försöker göra efter två minuter och vilka som återkommer dag två utan påminnelse. |
| 🟠 Claude Code · huvudutvecklare | ✅ K-03 klar. | Inget pågående uppdrag. Inväntar speltest 147 och Daniels beslut om 169. |
| 🔵 Codex · specialist och granskare | ✅ Arbetsregler uppdaterade och K-08 överlämnad till Claude. | Inget aktivt granskningsuppdrag. |

T3 Code är arbetsytan. Tavlan visar vad som rapporterats i den här projektkopian. Den läser inte andra chattar automatiskt.

## Öppna uppgifter

| ID | Ansvarig | Status | Uppgift och förväntat resultat |
| --- | --- | --- | --- |
| 147 | Daniel | ⚪ Planerad | Låt fem personer prova spelet. Sammanställ observationerna från båda dagarna. |
| 169 | Daniel | 🟡 Väntar på beslut | Ta ställning till [tre val om huset](docs/DECISIONS.md#huset). Claude är föreslagen för genomförandet om Daniel beställer det. |

## Klart lokalt

| Datum | Ansvarig | Resultat |
| --- | --- | --- |
| 2026-12-28 | Claude Code | K-03 · 2.27.3 · Arbetsbranchen pushad. [Alla 13 jobb godkända på Linux](https://github.com/dgklab/dgkab/actions/runs/52274643833) för `c38c582` efter två underkända körningar. GitHub-flödet körs parallellt (`d8aa7b8`) och mätningen i `clear` är rättad (`c38c582`). [Resultat och kvarstående osäkerhet](docs/TEST_REPORT.md#k-03). |
| 2026-12-28 | Claude Code | K-08 · Bygge 160 säkrat i Git på `claude/great-brown-tak600`. Nybörjartestet i `b1ea1d3`, spelet 2.27.3 med regressionskontroller i `012224b`, testrapport och bilder i `e81ee3a`, arbetsregler och beslut i `82c244d`. Tavlan ligger i en egen commit därefter. Diff och länkar kontrollerade. Inga nya testkörningar, [befintlig testrapport](docs/TEST_REPORT.md) gäller. |
| 2026-12-28 | Claude och Codex | K-07 · 2.27.3 · Kortare nybörjartexter i `src`. [Nio fasta genomspelningar, sex bilder och omkörningar](docs/TEST_REPORT.md#k-07). 626 Node-tester godkända. Incheckat i `012224b`. |
| 2026-12-27 | Codex | K-06 · 2.27.2 · [27 fasta genomspelningar, synlighetstest och varierade spelvägar](docs/TEST_REPORT.md#k-06). 626 Node-tester godkända. Bara testverktyg och dokumentation. Incheckat i `b1ea1d3` och `e81ee3a`. |
| 2026-12-27 | Codex | K-01 · 2.27.2 · [Jämförelse av nio ordinarie genomspelningar och tre kontrollförsök](docs/TEST_REPORT.md#k-01) med [alla varierande texter](docs/audit/k-01/ordskillnader.md). Endast dokumentation. Incheckat i `e81ee3a`. |
| 2026-12-27 | Codex | K-05 · 2.27.2 · Stugan håller sig i bild vid rotation och knappen visar ”Build Footbridge” i liggande läge. [Regressionstester och sex bilder](docs/TEST_REPORT.md#k-05). Incheckat tillsammans med K-07 i `012224b`. |
| 2026-12-27 | Codex | K-02 · [Visuell granskning av 2.27.1](docs/audit/k-02/index.html) med 19 moment. [Metod och testutfall](docs/TEST_REPORT.md#k-02). Inga ändringar i spelet. Incheckat i `e81ee3a`. |
| 2026-12-27 | Codex | K-04 · Testverktygen och projektstyrningen sparade i två separata commits på arbetsbranchen. Spelversionen är oförändrad. |
| 2026-12-27 | Codex | Windows-stöd för testservern och `npm run lived`. Git ignorerar `node_modules/`. |
| 2026-12-27 | Codex | [626 Node-tester och tio webbläsarkörningar](docs/TEST_REPORT.md). Alla har passerat minst en gång. Mobiltestets ordantal varierar. |
| 2026-12-27 | Codex | [Arbetsregler](AGENTS.md), [Claude-instruktioner](CLAUDE.md) och [beslutslogg](docs/DECISIONS.md) på plats. |

## Så läser du tavlan

⚪ Planerad · 🟢 Pågår · 🟡 Väntar · 🔍 Granskas · ✅ Klar · 🔴 Blockerad

Fråga gärna **”Vad väntar på mig?”**, **”Vem arbetar med vad?”** eller **”Vad återstår inför nästa version?”**. Ange uppgiftens ID när du vill sätta igång något, till exempel **”Claude, börja med 169”**.

Se [backloggen](docs/BACKLOG.md) för hela versionsplanen och [beslutsloggen](docs/DECISIONS.md) för vad Daniel har godkänt.
