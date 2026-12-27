# Data storage, backup and retention

## Where the data is

Imports are kept in the browser's own storage on your computer, for your browser profile only. The Excel file itself is not kept, only the courses read from it. Nothing is sent anywhere: the page is built so that the browser blocks it from contacting any server.

The storage belongs to the browser, not to the HTML file. Another browser, profile or computer starts empty, and copying the HTML file does not copy your data.

## Who can see it

Anyone who can use your browser profile. There is no login and the data is not encrypted by the cockpit, so rely on your computer's lock screen and disk encryption. When opened from disk in Edge or Chrome, other HTML files you open from disk may technically be able to reach the same storage. Do not open unknown HTML files in that profile.

## What is stored

| Stored | Not stored |
|---|---|
| Course details, dates, places, formats | Columns headed as participant names or lists, e-mail, phone or personal numbers |
| Number of registered participants and capacity | Other unrecognised columns, unless you tick them at import |
| Trainer names and hours, needed for workload | Text that looks like names in a number column |
| File name, import time, data checks, your settings | The Excel file |

A few harmless headings, such as Language and Region, are ticked from the start. The recognition of personal columns goes by the heading and cannot be perfect, so ask for an export without participant details if you can. Trainer names are personal data too. Check with your data protection contact before using the cockpit for a whole team.

## Backup

**Data Import > Download backup** saves all imports and settings in one `.json` file. Do it once a month, and before changing computer or clearing the browser. The cockpit reminds you after 35 days. Keep the file where the course plan itself may be kept: it is readable text and contains trainer names.

**Restore from backup** adds the imports that are missing. It never deletes or overwrites imports already there. A damaged file is refused and nothing changes. Settings are taken from the backup only if you have no imports of your own.

**Export everything to Excel** is for reading and sharing. It cannot be restored.

## Retention and deletion

Data stays until you delete it. There is no automatic limit, because the Academy's rule is not known.

- One import: **Data Import > Import history > Delete**
- Everything: **Settings > Delete all data**

Deletion is permanent and does not reach backups or Excel exports you have saved. Clearing the browser's site data also deletes everything, as does a company policy that clears it on closing. Ask IT whether such a policy applies before you rely on the history.

## Updating the cockpit

Download a backup, then replace the HTML file with the new one under the same name in the same folder. If your data does not appear, restore the backup.
