# Kinwood · Daniels beslut

[Projektöversikt](../PROJECT_STATUS.md) · [Backlogg](BACKLOG.md) · [Testresultat](TEST_REPORT.md)

**Senast uppdaterad 2026-12-27 av Codex.** Daniel fattar besluten. Den som tar emot ett beslut dokumenterar datum, val och konsekvens här.

## Öppna frågor

| När | Daniel tar ställning till | Underlag |
| --- | --- | --- |
| Nästa tekniska uppgift | Ska Codex först undersöka textmängden (K-01) eller göra en visuell granskning (K-02)? | [Testrapport](TEST_REPORT.md#ordantal) |
| Före nästa innehållsetapp | Vad visar speltestet med fem personer på två dagar? Behöver planen för 2.28 ändras? | [Punkt 147 och 149](BACKLOG.md) · [Speltestprotokoll](playtest/index.html) |
| Före eventuell byggstart för punkt 169 | Vilken lösning, vilket stöd för sparfiler och vilka hus ska ingå? | [Huset](#huset) |

## Huset

[Designstudien för punkt 169](HOUSE_IN_STAGES.md) beskriver ett förslag. De tre frågorna är fortfarande öppna.

| Val | Alternativ | Studiens rekommendation |
| --- | --- | --- |
| 169.1 · Byggsätt | A. Gruppera material i kortet. B. Bygg i fyra etapper. C. Bygg av lösa delar. | B. Stomme, väggar, tak och inredning. |
| 169.2 · Sparfiler | Tillåt ett nytt valfritt fält för ett påbörjat hus eller behåll nuvarande format. | Alternativ B behöver lagra pågående bygge. Kontrollera även vad som händer i äldre spelversioner. |
| 169.3 · Omfattning | Börja med Forest Cabin eller ta med fler hustyper direkt. | Forest Cabin först. Ta ställning till grannhus senare. |

Daniel kan svara med en rad per val. Nya berättelsetexter för etapperna ska visas för Daniel före införande.

Övriga långsiktiga frågor om barnet i 2.31, App Store och konton finns i [backloggens beslut B–D](BACKLOG.md#decisions-waiting).

## Bekräftade beslut

| Datum | Beslutsfattare | Beslut | Konsekvens |
| --- | --- | --- | --- |
| 2026-12-27 | Daniel | Genomför Windows-anpassningen och den automatiserade testningen. | Codex får ändra testmiljön. Spelkoden lämnas orörd i uppdraget. [Resultat](TEST_REPORT.md). |
| 2026-12-27 | Daniel | Inför en gemensam projektöversikt, arbetsregler, testrapport och beslutslogg. | Claude och Codex uppdaterar [samma tavla](../PROJECT_STATUS.md) när de arbetar i denna projektkopia. |
| 2026-12-27 | Daniel | Säkra Windows-anpassningen och projektstyrningen i Git. | Codex checkar in arbetet på `claude/great-brown-tak600` och synkroniserar med GitHub. |

Vid ett nytt beslut, flytta frågan till tabellen över bekräftade beslut och uppdatera uppgiften på tavlan. Om ett beslut ersätts, spara historiken och hänvisa till det nya beslutet.
