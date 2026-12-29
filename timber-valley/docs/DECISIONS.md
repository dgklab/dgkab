# Kinwood · Daniels beslut

[Projektöversikt](../PROJECT_STATUS.md) · [Backlogg](BACKLOG.md) · [Testresultat](TEST_REPORT.md)

**Senast uppdaterad 2026-12-29 av Claude Code.** Daniel fattar besluten. Den som tar emot ett beslut dokumenterar datum, val och konsekvens här.

## Öppna frågor

| När | Daniel tar ställning till | Underlag |
| --- | --- | --- |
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
| 2026-12-29 | Daniel | Arbeta med Kinwood i två timmar. Pusha den verifierade versionen och kontrollera GitHub. | Claude får pusha till `claude/great-brown-tak600` och följa GitHub-testerna. Ingen merge eller publicering. Besluten om huset och speltest 147 återstår. |
| 2026-12-29 | Daniel | Gör de klickbara platserna vid de övervuxna byggnaderna tydligare och visa delmålen i det öppna målkortet som en punktlista. | 173 omfattar även Daniels observationer om trög start i Safari på iPhone, tätt stående träd och svårigheten att förstå gårdens layout. Materiallistorna och besluten om huset i 169 berörs inte. Leveransen är lokal, utan push, publicering eller PR. |
| 2026-12-29 | Claude Code, inom 173 | Flytta träd som står för tätt i stället för att ta bort dem, och bara i nya världar. Visa ljus vid placering bara för vedställets par och par som spelaren redan hittat. Låt bänk, vedställ och såg börja på sina gamla stenar när de är nära. | Antalet träd och sparade världar är oförändrade och de dolda paren förblir hemligheter. Daniel kan ändra valen. |
| 2026-12-27 | Daniel | Genomför Windows-anpassningen och den automatiserade testningen. | Codex får ändra testmiljön. Spelkoden lämnas orörd i uppdraget. [Resultat](TEST_REPORT.md). |
| 2026-12-27 | Daniel | Inför en gemensam projektöversikt, arbetsregler, testrapport och beslutslogg. | Claude och Codex uppdaterar [samma tavla](../PROJECT_STATUS.md) när de arbetar i denna projektkopia. |
| 2026-12-27 | Daniel | Säkra Windows-anpassningen och projektstyrningen i Git. | Codex checkar in arbetet på `claude/great-brown-tak600` och synkroniserar med GitHub. |
| 2026-12-27 | Daniel | Prioritera den visuella granskningen K-02. | Codex granskar båda skärmriktningarna och lämnar bilder och prioriterade fynd. K-01 om textmängden ligger kvar som förslag. |
| 2026-12-27 | Daniel | Genomför K-05 för de två högst prioriterade fynden i K-02. | Codex rättar ljusringen vid rotation och byggkortets namn samt lägger till regressionstester. |
| 2026-12-27 | Daniel | Prioritera K-01 om nybörjartestets ordantal. | Codex jämför upprepade körningar och föreslår en lösning med oförändrade testgränser. |
| 2026-12-27 | Daniel | Genomför K-06 enligt [förslaget från K-01](TEST_REPORT.md#k-01). | Codex stabiliserar nybörjartestet och kontrollerar textens synlighet. Gränserna och prov med varierande spelvägar behålls. |
| 2026-12-27 | Daniel | Genomför K-07. | Claude kortar nybörjartexterna. Codex granskar och verifierar med oförändrade ordgränser. Daniel tar ställning till designändringar. |
| 2026-12-28 | Daniel | Gör Claude Code till huvudutvecklare och lämna över K-08 till Claude. | Claude ansvarar även för tester, dokumentation och Git. Codex används för [specialiststöd och oberoende granskning](../AGENTS.md#när-codex-behövs). Riktmärket är 80–90 procent av arbetet för Claude. Daniel beslutar om publicering. |
| 2026-12-28 | Daniel | Pusha arbetsbranchen och genomför K-03. | Claude pushar `claude/great-brown-tak600` till `dgklab/dgkab` utan force och följer GitHub-testerna till slutresultat. Beslutet omfattar inte merge, PR eller release. |
| 2026-12-28 | Daniel | Genomför K-09 enligt förslaget från K-03. | Claude gör den långa genomspelningen upprepningsbar och behåller ett varierat läge. Uppdraget gäller testverktyg och dokumentation. Spelet, versionen, kraven och tidsgränserna ändras inte. Ingen push, PR eller publicering ingår. |
| 2026-12-28 | Daniel | Rätta 172 som version 2.27.4 och pusha till GitHub. | Claude låter instängda grannar ta sig mellan träden, pushar K-09 och rättningen till `claude/great-brown-tak600` utan force och följer testerna. Beslutet omfattar inte merge, PR eller release. |

Vid ett nytt beslut, flytta frågan till tabellen över bekräftade beslut och uppdatera uppgiften på tavlan. Om ett beslut ersätts, spara historiken och hänvisa till det nya beslutet.
