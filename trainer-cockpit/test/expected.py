"""Independent calculation of the headline figures, straight from the Excel files.
Deliberately shares no code with the application."""
import json, math, re, sys, datetime as dt, collections
import openpyxl
def load(path):
    ws = openpyxl.load_workbook(path).active
    rows = list(ws.iter_rows(values_only=True)); h = next(i for i, r in enumerate(rows) if r[0] == 'Course ID')
    out = {}
    for r in rows[h + 1:]:
        d = dict(zip(rows[h], r))
        if not isinstance(d['Start date'], dt.datetime): continue
        out[d['Course ID']] = d                                            # a repeated row replaces itself
        d['s'], d['e'] = d['Start date'].date(), d['End date'].date()
        d['reg'] = d['Registered participants'] if isinstance(d['Registered participants'], int) else None
        d['max'] = d['Max participants']; d['days'] = [d['s'] + dt.timedelta(i) for i in range((d['e'] - d['s']).days + 1)]
        d['days'] = [x for x in d['days'] if x.weekday() < 5]
        t = lambda k: int(d[k][:2]) + int(d[k][3:]) / 60
        d['h'] = d['Training hours'] if d['Training hours'] is not None else (t('End time') - t('Start time')) * len(d['days'])
        d['tr'] = {}
        for p in d['Trainer'].split('; '):
            m = re.match(r'(.*) \((\d+)h\)', p); d['tr'][m[1] if m else p] = float(m[2]) if m else d['h']
        d['off'] = d['Status'] == 'Cancelled'
    return out
cur, prev, today = load(sys.argv[1]), load(sys.argv[2]), dt.date.fromisoformat(sys.argv[3])
r = lambda x: str(math.floor(x + .5)); r1 = lambda x: f'{math.floor(x * 10 + .5) / 10:g}'
up = [c for c in cur.values() if c['e'] >= today and not c['off'] and c['Status'] != 'Completed']
def crit(c, day, lim=14): return bool(not c['off'] and c['Status'] != 'Completed' and c['reg'] is not None and c['max'] and 0 <= (c['s'] - day).days <= lim and c['reg'] / c['max'] < .5)
def scope(who):
    cs = [c for c in up if who is None or who in c['tr']]; both = [c for c in cs if c['reg'] is not None and c['max']]
    fut = lambda c: [x for x in c['days'] if x >= today]; hrs = lambda c: (c['h'] if who is None else c['tr'][who]) * len(fut(c)) / len(c['days'])
    fmt = lambda f: r(sum(hrs(c) for c in cs if c['Delivery format'] == f))
    return dict(courses=str(len(cs)), reg=r(sum(c['reg'] or 0 for c in cs)), fill=r(100 * sum(c['reg'] for c in both) / sum(c['max'] for c in both)) + '%', critical=str(sum(crit(c, today) for c in cs)),
        days=str(sum(len(fut(c)) for c in cs) if who is None else len({x for c in cs for x in fut(c)})), hours=r(sum(map(hrs, cs))), dist=fmt('Distance learning'), face=fmt('Face-to-face'))
names = sorted({t for c in up for t in c['tr']}); both = [c for c in up if c['reg'] is not None and c['max']]
ch = collections.Counter(); asof = dt.date.fromisoformat(re.search(r'\d{4}-\d\d-\d\d', sys.argv[2])[0])
for k, c in cur.items():
    p = prev.get(k)
    if p is None:
        ch['New course'] += c['e'] >= asof; ch['Became critical'] += bool(crit(c, today)); continue
    ch['Cancelled'] += c['off'] and not p['off']; ch['Rescheduled'] += (c['s'], c['e'], c['Start time']) != (p['s'], p['e'], p['Start time']); ch['Trainer changed'] += set(c['tr']) != set(p['tr'])
    if None not in (c['reg'], p['reg']): ch['Registrations up'] += c['reg'] > p['reg']; ch['Registrations down'] += c['reg'] < p['reg']
    ch['Became critical'] += bool(crit(c, today)) and not crit(p, asof)
ch['No longer in the file'] = sum(k not in cur and p['e'] >= today for k, p in prev.items())
fill = 100 * sum(c['reg'] for c in both) / sum(c['max'] for c in both)
print(json.dumps(dict(scopes={'team': scope(None), **{n: scope(n) for n in names}}, fill1=r1(fill) + '%', places=str(sum(max(0, c['max'] - c['reg']) for c in both)), critical30=sum(bool(crit(c, today, 30)) for c in up),
    trainerHours=r1(sum(c['tr'][n] * sum(x >= today for x in c['days']) / len(c['days']) for c in up for n in c['tr'])), trainerDays=str(sum(len({x for c in up if n in c['tr'] for x in c['days'] if x >= today}) for n in names)), changes=ch)))
