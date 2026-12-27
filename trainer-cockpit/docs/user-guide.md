# User guide

## First time

1. Save `Trainer-Cockpit.html` in a folder that will stay put, and open it in Edge or Chrome. Bookmark it.
2. Choose **Explore with demonstration data** to look around, or drop your own Excel file anywhere on the page.
3. Pick your name when asked. The cockpit then opens on your own courses. Change this under **Settings**.

Demonstration data is marked with a yellow bar. **Remove and start with your own file** clears it, and it is also removed automatically when you confirm your first own import.

## Every Tuesday

1. Drop the new file anywhere on the page, or use **Data Import > Choose file**.
2. Check **Data describes**. It is taken from a date in the file name (such as `plan_2027-01-05.xlsx`), otherwise it is today.
3. Look through **Data checks** and **Compared with the previous week**.
4. Select **Import**. Nothing is saved before that.

You can choose several weekly files at once to build up history. They are taken in date order, one review at a time.

If a corrected file arrives the same week, import it as well. Changes are still compared with the week before. The same file cannot be imported twice.

### What the file needs

| Need | Columns |
|---|---|
| Required | Course name, start date |
| Recommended | Course ID, end date, trainer, registered, maximum participants, duration, delivery format |
| Used if present | Location, status, category, brand, start and end time, hours per trainer, second and third trainer, available places |

Headings in English, Swedish and German are recognised, in any order, also when the table starts further down the sheet. Use **Review columns** to correct a match. Your choices are remembered for the next file.

A **course ID** matters most: it lets the cockpit follow a course that is moved or renamed. Without one, courses are matched by name, date and place, and you are asked when a match is uncertain.

The file must be `.xlsx` or `.xlsm` without a password. Save older `.xls` files as `.xlsx` first.

### Data checks

| Result | Meaning |
|---|---|
| Left out | The row has no usable name or start date. The course is not shown. |
| Check | A value is missing or unreadable. It is treated as missing, never as zero. |
| For information | Worth a look, but nothing is affected. |

## The pages

| Page | Question it answers |
|---|---|
| My Overview | What do I need to act on, and what is coming? |
| Upcoming Activities | When, where and what do I teach? Table, calendar or timeline |
| Course Occupancy | Which courses have room, and how is registration moving? |
| Critical Courses | Which courses are at risk, why, and what could I do? |
| Trainer Workload | How much am I teaching, week by week? |
| Delivery Formats | How is training split between face-to-face, distance and hybrid? |
| Weekly Changes | What is different since the last file? |

**Showing**, **Period**, **Find course** and **Filters** act on all of these. Active filters are listed under the bar, with **Reset filters**. Two exceptions: Weekly Changes always covers the whole file regardless of period, and the tables that compare trainers always show all trainers.

Select any course name to see its details, registration history and suggested next steps.

## Status

| Status | Default rule |
|---|---|
| Critical | Below 50% full and 14 days or less to the start |
| Warning | Below 70% full and 30 days or less to the start |
| Below target, early | Below 70%, but more than 30 days away |
| Healthy | 70% or more |
| Fully booked | 100% |
| Overbooked | Above 100% |
| No fill data | Capacity or registrations are missing in the file |

These limits are proposals. Change them under **Settings**, where you can also try an example. Suggested steps are advice only: the cockpit never cancels anything.

## Reading the figures

- **Average fill rate** is all registered participants divided by all places, so large courses weigh more than small ones.
- **Training days** are dates with training. **Full days** are training hours divided by 8 (adjustable). Two half-days are two training days and one full day.
- **No longer in the file** means just that. It is never read as a cancellation.
- An empty day is not necessarily free. Holidays, travel and other work are not in the file.

Every definition is listed under **Settings > How the figures are defined**.

## If something looks wrong

| You see | Do this |
|---|---|
| A figure is "–" | The file lacks what is needed. See the data checks on the Data Import page. |
| Wrong day and month | Check the note on dates in the review. Ask for real Excel dates rather than text. |
| A course shown as new that is not | Its ID or its name and date changed. Compare the two files. |
| "This browser does not allow saving" | Leave the private window, or ask IT about the browser policy. |
| Everything is gone | Restore your backup. See [data and backup](data-and-backup.md). |
