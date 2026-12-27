# Kinwood · Vem gör vad?

**2.27.1 · Uppdaterad 2026-12-27 av Codex**

Arbetsbranch [claude/great-brown-tak600](https://github.com/dgklab/dgkab/tree/claude/great-brown-tak600/timber-valley). Windows-anpassningen finns i [b2acf5a](https://github.com/dgklab/dgkab/commit/b2acf5a895dd2937a807c21a1ce49c5335e7648e).

**Nästa steg för Daniel** är att ordna [speltestet med fem personer](docs/playtest/index.html) enligt [backlogg 147](docs/BACKLOG.md). **Nästa tekniska förslag** är att Codex undersöker varför textmängden varierar i mobiltestet.

## Just nu

| Vem | Senast rapporterat | Nästa steg |
| --- | --- | --- |
| 🟣 Daniel · spelägare | Speltestet på två dagar saknar rapporterade resultat. | Se vad spelarna försöker göra efter två minuter och vilka som återkommer dag två utan påminnelse. |
| 🟠 Claude · speldesign och utveckling | Inget pågående uppdrag rapporterat här. | Invänta Daniels val om [huset i etapper](docs/DECISIONS.md#huset). |
| 🔵 Codex · teknik och kvalitet | K-04 klar. Windows-anpassningen och projektstyrningen är incheckade på arbetsbranchen. | K-01 och K-02 väntar på prioritering. Linux-resultatet följs upp i K-03. |

T3 Code är arbetsytan. Tavlan visar vad som rapporterats i den här projektkopian. Den läser inte andra chattar automatiskt.

## Öppna uppgifter

| ID | Ansvarig | Status | Uppgift och förväntat resultat |
| --- | --- | --- | --- |
| 147 | Daniel | ⚪ Planerad | Låt fem personer prova spelet. Sammanställ observationerna från båda dagarna. |
| K-01 | Codex, föreslagen | 🟡 Väntar på prioritering | Jämför [ordantalet](docs/TEST_REPORT.md#ordantal) vid upprepade körningar med samma skärm och startvärde. Redovisa vilka texter som varierar och föreslå en åtgärd. |
| K-02 | Codex, föreslagen | 🟡 Väntar på prioritering | Granska spelet visuellt i stående och liggande läge. Lämna bilder och prioriterade fynd till Daniel. |
| 169 | Daniel | 🟡 Väntar på beslut | Ta ställning till [tre val om huset](docs/DECISIONS.md#huset). Claude är föreslagen för genomförandet om Daniel beställer det. |
| K-03 | Codex, föreslagen | 🟡 Väntar på verifiering | Kontrollera [Linux-resultaten på GitHub](https://github.com/dgklab/dgkab/actions/workflows/timber-valley.yml). Dokumentera vilken commit som testades. |

## Klart lokalt

| Datum | Ansvarig | Resultat |
| --- | --- | --- |
| 2026-12-27 | Codex | K-04 · Testverktygen och projektstyrningen sparade i två separata commits på arbetsbranchen. Spelversionen är oförändrad. |
| 2026-12-27 | Codex | Windows-stöd för testservern och `npm run lived`. Git ignorerar `node_modules/`. |
| 2026-12-27 | Codex | [626 Node-tester och tio webbläsarkörningar](docs/TEST_REPORT.md). Alla har passerat minst en gång. Mobiltestets ordantal varierar. |
| 2026-12-27 | Codex | [Arbetsregler](AGENTS.md), [Claude-instruktioner](CLAUDE.md) och [beslutslogg](docs/DECISIONS.md) på plats. |

## Så läser du tavlan

⚪ Planerad · 🟢 Pågår · 🟡 Väntar · 🔍 Granskas · ✅ Klar · 🔴 Blockerad

Fråga gärna **”Vad väntar på mig?”**, **”Vem arbetar med vad?”** eller **”Vad återstår inför nästa version?”**. Ange uppgiftens ID när du vill sätta igång något, till exempel **”Codex, börja med K-01”**.

Se [backloggen](docs/BACKLOG.md) för hela versionsplanen och [beslutsloggen](docs/DECISIONS.md) för vad Daniel har godkänt.
