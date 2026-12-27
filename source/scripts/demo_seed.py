"""Build a demo data set for Roshan: December 2026, two branches, 200,000 SAR of sales,
with spending, payments, partner debts, warehouse custody and everything else in use."""
import json, random
random.seed(7)
B = ['الغويلا', 'الشرفة']
RJn, AHn = 'حساب الراجحي - المؤسسة', 'حساب الأهلي - المؤسسة'
RJ, AH = 'bank:' + RJn, 'bank:' + AHn
DAYS = list(range(1, 31))           # all of November
TOTAL = 200000
AT = lambda d, h=22: f'2026-11-{min(d,30):02d}T{h:02d}:00:00.000Z' if d<=30 else f'2026-12-01T{h:02d}:00:00.000Z'
DT = lambda d: f'2026-11-{d:02d}'
uid = (lambda c=[0]: (lambda p: (c.__setitem__(0, c[0] + 1), f'{p}{c[0]:04d}')[1]))()
CASH = {'الغويلا': 'ahmad', 'الشرفة': 'khaled'}

# ---- sales: 24 slips summing exactly to 200,000 (Shurfa a bit smaller) ----
PAIRS = [(d, b) for d in DAYS for b in B]
w = [(1.15 if b == 'الغويلا' else 0.85) * random.uniform(0.8, 1.25) for d, b in PAIRS]
tot = [round(TOTAL * x / sum(w)) for x in w]
tot[-1] += TOTAL - sum(tot)
days, shifts, spend = [], [], []
i = 0
for d, b in PAIRS:
    if True:
        t = tot[i]; i += 1
        cash = round(t * random.uniform(.32, .38)); mada = round(t * random.uniform(.27, .31)); drv = round(t * .05)
        rj = round(t * random.uniform(.15, .19)); ah = t - cash - mada - drv - rj
        exps = []
        if d % 2: exps.append({'c': 'gas', 'a': random.choice([120, 148, 150]), 'n': ''})
        exps.append({'c': 'fuel', 'a': 100, 'n': ''})
        if d % 4 == 0: exps.append({'c': 'other', 'a': random.choice([35, 60, 80]), 'n': random.choice(['صيانة باب الثلاجة', 'تسوية نقد لزبون', 'ريد'])})
        if b == 'الغويلا' and d % 3 == 0 and d != 3: exps.append({'c': 'wh', 'a': random.choice([1200, 1500, 1800, 2000, 2200]), 'n': 'عهدة المستودع'})
        if b == 'الشرفة' and d in (5, 9, 15, 22, 27): exps.append({'c': 'wh', 'a': 1200, 'n': 'عهدة المستودع'})
        if b == 'الغويلا' and d == 3: exps.append({'c': 'pd', 'a': 300, 'n': '', 'p': 'مهدي حمد', 't': 'buy'})
        if b == 'الشرفة' and d == 6: exps.append({'c': 'pd', 'a': 500, 'n': '', 'p': 'مسعود صالح', 't': 'draw'})
        sm = lambda k: sum(x['a'] for x in exps if x['c'] == k)
        row = {'id': uid('da'), 'branch': b, 'date': DT(d), 'by': CASH[b], 'at': AT(d), 'cash': cash, 'foodicsCash': cash, 'mada': mada, 'madaDriver': drv,
               'bank': {RJn: rj, AHn: ah}, 'cards': {'mada': mada + drv}, 'match': 'ok', 'exps': exps, 'wh': sm('wh') or '', 'gas': sm('gas') or '', 'fuel': sm('fuel') or '',
               'other': sm('other') or '', 'pd': sm('pd') or '', 'otherNote': ' + '.join(x['n'] for x in exps if x['c'] == 'other' and x['n']),
               'spender': {'ahmad': 'أحمد', 'khaled': 'خالد'}[CASH[b]], 'handedBy': CASH[b], 'handedAt': AT(d, 23)}
        if sm('wh') and d >= 26: row['whNeed'] = 1                     # newer slips need the keeper's «استلمت»
        if d < 30: row.update({'received': True, 'recvBy': 'admin', 'recvAt': AT(d + 1, 9)})
        if b == 'الغويلا' and d == 8:                                  # Mahdi repays 300 at the cashier, approved
            row['pdR'] = [{'id': 'pr1', 'p': 'مهدي حمد', 'a': 300, 'n': None, 'by': 'ahmad', 'at': AT(8, 18), 'ok': True}]
            spend.append({'id': uid('pp'), 'pot': 'pdpay', 'dir': 'pdpay', 'p': 'مهدي حمد', 'amt': 300, 'src': 'day', 'date': DT(8),
                          'note': 'استلمه الكاشير — يومية الغويلا ' + DT(8), 'by': 'admin', 'at': AT(9, 9), 'dayId': row['id']})
        days.append(row)

# day 12 Shurfa: still open → the cashier saved a mid-day warehouse withdrawal, waiting for the keeper
# shift handover on day 11 (Ghuwaila), confirmed with a 50 shortfall
shifts.append({'id': 'sh0001', 'branch': 'الغويلا', 'date': DT(11), 'from': 'ahmad', 'fromN': 'أحمد', 'to': 'faisal', 'toN': 'فيصل', 'a': 1250, 'st': 'ok', 'got': 1200, 'diff': -50, 'at': AT(11, 15), 'okAt': AT(11, 16)})

# ---- people, companies, fixed costs ----
staff = [{'id': 'st1', 'name': 'حمد خنينة', 'basic': 2500, 'title': 'شيف شرقي', 'branch': 'الغويلا', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st2', 'name': 'أختر', 'basic': 2000, 'title': 'شيف معجنات وموالح', 'branch': 'الغويلا', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st3', 'name': 'علي داوود', 'basic': 1800, 'title': 'مساعد شيف', 'branch': 'الشرفة', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st4', 'name': 'رياض', 'basic': 1400, 'title': 'سائق', 'branch': 'الشرفة', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st5', 'name': 'سلطان مساعد', 'basic': 3000, 'title': 'أمين مستودع', 'branch': 'المستودع', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st6', 'name': 'أحمد (كاشير)', 'basic': 3500, 'title': 'كاشير', 'branch': 'الغويلا', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st7', 'name': 'خالد (كاشير)', 'basic': 3500, 'title': 'كاشير', 'branch': 'الشرفة', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st8', 'name': 'محمد شريف', 'basic': 4000, 'title': 'شيف غربي', 'branch': 'الغويلا', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st9', 'name': 'كمال', 'basic': 2800, 'title': 'شيف معجنات وموالح', 'branch': 'الشرفة', 'status': 'active', 'payDay': '28', 'm': {}},
         {'id': 'st10', 'name': 'سامي', 'basic': 2200, 'title': 'مندوب', 'branch': 'إدارة روشان', 'status': 'active', 'payDay': '28', 'm': {}}]
companies = [{'id': 'co1', 'name': 'مصنع التاج السعودي للبلاستك', 'supply': 'تغليف'}, {'id': 'co2', 'name': 'حلوى برلين', 'supply': 'مواد خام'},
             {'id': 'co3', 'name': 'مطاحن الأولى', 'supply': 'دقيق'}]
fixed = [{'id': 'fx1', 'name': 'أجار الغويلا', 'amount': 4167, 'payDay': 1}, {'id': 'fx2', 'name': 'أجار الشرفة', 'amount': 1910, 'payDay': 1},
         {'id': 'fx3', 'name': 'كهرباء الغويلا', 'amount': 2800, 'payDay': 10}, {'id': 'fx4', 'name': 'كهرباء الشرفة', 'amount': 1600, 'payDay': 10},
         {'id': 'fx5', 'name': 'انترنت وجوالات', 'amount': 450, 'payDay': 15}]

def tin(pot, src, amt, d, note='', **k): spend.append({'id': uid('sp'), 'pot': pot, 'dir': 'in', 'src': src, 'amt': amt, 'date': DT(d), 'note': note, 'by': 'admin', 'at': AT(d, 10), **k})
def out(pot, amt, d, pay, **k):
    r = {'id': uid('sp'), 'pot': pot, 'dir': 'out', 'amt': amt, 'date': DT(d), 'by': k.pop('by', 'admin'), 'at': AT(d, 12), 'paySrc': pay, 'pend': None, **k}
    spend.append(r); return r

# funding the cards from the wallet
tin('fixed', 'cash', 6000, 2); tin('fixed', RJ, 4000, 2); tin('fixed', 'mada', 3000, 10)
tin('pay', 'mada', 20000, 28); tin('pay', 'cash', 8000, 28)
tin('co', AH, 20000, 6); tin('co', 'mada', 25000, 9)
tin('dly', 'cash', 2500, 4)
tin('wh', 'cash', 15000, 7, 'تعبئة العهدة', whNeed=1); tin('wh', RJ, 8000, 29, 'تعبئة العهدة', whNeed=1)
# fixed costs
out('fixed', 4167, 2, {'cash': 4167}, fxId='fx1', desc='أجار الغويلا')
out('fixed', 1910, 2, {RJ: 1910}, fxId='fx2', desc='أجار الشرفة')
out('fixed', 2800, 10, {RJ: 2090, 'mada': 710}, fxId='fx3', desc='كهرباء الغويلا')
p = out('fixed', 1600, 10, {}, fxId='fx4', desc='كهرباء الشرفة'); p.update({'pend': 1, 'resSrc': {'mada': 1600}})   # «أحوّله بعدين»
out('fixed', 450, 11, {'cash': 450}, fxId='fx5', desc='انترنت وجوالات')
# salaries (Riyad gets half now)
PAYM = {'st1': 2500, 'st2': 2000, 'st5': 3000, 'st6': 3500, 'st7': 3500, 'st8': 4000}
for sid, a in (('st1', 2500), ('st2', 2000), ('st3', 1800), ('st4', 700), ('st5', 3000), ('st6', 3500), ('st7', 3500), ('st8', 4000), ('st9', 2800), ('st10', 2200)):
    out('pay', a, 28, {'mada': a} if sid in PAYM else {'cash': a}, stId=sid, desc='راتب ديسمبر' + (' — دفعة أولى' if sid == 'st4' else ''))
# companies
out('co', 6500, 6, {AH: 6500}, coId='co1', invNo='4471', desc='أكياس وعلب تغليف')
out('co', 12400, 9, {AH: 12400}, coId='co3', invNo='A-882', desc='دقيق فاخر 80 كيس')
out('co', 15800, 10, {'mada': 15800}, coId='co2', invNo='B-5520', desc='شوكولاتة ومكسرات بالجملة')
out('co', 8700, 11, {'mada': 8700, }, coId='co3', invNo='A-901', desc='دقيق وسميد')
# daily shop spending
out('dly', 1150, 4, {'cash': 1150}, desc='صحون وعلب تقديم')
out('dly', 640, 8, {'cash': 640}, desc='منظفات')
# the warehouse keeper spends from custody (cash that came from the slips + the 2,000 transfer)
out('wh', 1650, 4, {'daily:الغويلا': 1650}, desc='سكر وزبدة', coName='', by='sultan')
out('wh', 977, 7, {'daily:الغويلا': 977}, coId='co2', invNo='4266272', desc='شوكولاتة العيد', by='sultan')
out('wh', 2100, 8, {'cash': 2000, 'daily:الغويلا': 100}, desc='حليب وقشطة', by='sultan')
out('wh', 4300, 8, {'cash': 4300}, desc='زبدة وسمن', by='sultan')
out('wh', 3650, 9, {'cash': 3650}, desc='بيض وحليب', by='sultan')
out('wh', 2900, 11, {'cash': 2900}, desc='فواكه وتزيين', by='sultan')
out('wh', 1300, 10, {'daily:الشرفة': 1300}, desc='مكسرات', by='sultan')
# he gives back 500 of what is left
spend.append({'id': uid('sp'), 'pot': 'wh', 'dir': 'in', 'amt': -500, 'src': 'daily:الغويلا', 'date': DT(11), 'note': 'باقي عهدة', 'ret': 1, 'by': 'admin', 'at': AT(11, 13)})
# keeper confirmations: the admin transfer and day 9 (Ghuwaila) confirmed; day 9 Shurfa and the mid-day 800 still waiting
d9 = next(x for x in days if x['branch'] == 'الغويلا' and x['date'] == DT(27))
ackT = next(x for x in spend if x['pot'] == 'wh' and x.get('whNeed'))
spend += [{'id': uid('ak'), 'pot': 'wh', 'dir': 'ack', 'ref': 'sp:' + ackT['id'], 'amt': 15000, 'date': DT(7), 'by': 'sultan', 'at': AT(7, 14)},
          {'id': uid('ak'), 'pot': 'wh', 'dir': 'ack', 'ref': 'day:' + d9['id'], 'amt': d9['wh'], 'date': DT(10), 'by': 'sultan', 'at': AT(10, 8)}]
# keeper asks for a top-up, and reports handing back 300
spend += [{'id': uid('rq'), 'pot': 'wh', 'dir': 'req', 'amt': 2000, 'note': 'مشتريات الأسبوع', 'date': DT(30), 'by': 'sultan', 'at': AT(30, 9)},
          {'id': uid('rq'), 'pot': 'wh', 'dir': 'req', 'kind': 'ret', 'amt': 300, 'note': 'باقي من فاتورة الحليب', 'date': DT(30), 'by': 'sultan', 'at': AT(30, 11)}]
# supplier invoices recorded by the warehouse keeper, waiting for payment
spend += [{'id': uid('bl'), 'pot': 'coinv', 'dir': 'bill', 'coId': 'co2', 'invNo': 'B-5611', 'amt': 4600, 'vat': 600, 'vatMode': 'incl', 'supVat': '310123456700003', 'desc': 'شوكولاتة', 'date': DT(24), 'by': 'sultan', 'at': AT(24, 12)},
          {'id': uid('bl'), 'pot': 'coinv', 'dir': 'bill', 'coId': 'co3', 'invNo': 'A-950', 'amt': 2300, 'vat': 300, 'vatMode': 'incl', 'supVat': '300987654300003', 'desc': 'دقيق', 'date': DT(27), 'by': 'sultan', 'at': AT(27, 12)}]
companies[1]['vatNo'] = '310123456700003'; companies[2]['vatNo'] = '300987654300003'
# Masoud repays 500 by bank transfer
spend.append({'id': uid('pp'), 'pot': 'pdpay', 'dir': 'pdpay', 'p': 'مسعود صالح', 'amt': 500, 'src': AH, 'date': DT(10), 'note': 'تحويل بنكي', 'by': 'admin', 'at': AT(10, 12)})

permits = [{'id': 'pm1', 'type': 'رخصة البلدية', 'entity': 'الغويلا', 'number': '44021', 'start': '2025-12-30', 'end': '2026-12-30'},
           {'id': 'pm2', 'type': 'رخصة البلدية', 'entity': 'الشرفة', 'number': '44388', 'start': '2026-01-07', 'end': '2027-01-07'},
           {'id': 'pm3', 'type': 'الدفاع المدني', 'entity': 'الغويلا', 'number': 'DF-118', 'start': '2026-03-01', 'end': '2027-03-01'},
           {'id': 'pm4', 'type': 'تأمين سيارة', 'entity': 'الغويلا', 'number': 'INS-77', 'start': '2025-11-02', 'end': '2026-11-02'},
           {'id': 'pm5', 'type': 'عقد جمع نفايات', 'entity': 'الشرفة', 'number': '', 'start': '2025-02-05', 'end': '2026-02-05'},
           {'id': 'pm6', 'type': 'السجل التجاري', 'entity': 'إدارة روشان', 'number': '1010998877', 'start': '2026-06-01', 'end': '2027-06-01'}]

lists = {'salesBranches': B, 'branches': B + ['المستودع', 'إدارة روشان'], 'bankAccounts': [RJn, AHn], 'paySources': ['النقد', 'المدى', RJn, AHn],
         'partners': ['عبدالله مسفر', 'عبدالله هادي', 'مسعود صالح', 'مهدي حمد'], 'permitTypes': ['رخصة البلدية', 'الدفاع المدني', 'تأمين سيارة', 'عقد جمع نفايات', 'السجل التجاري'],
         'otherNotes': ['صيانة باب الثلاجة', 'تسوية نقد لزبون', 'ريد'], 'employees': [s['name'] for s in staff]}
data = {'days': days, 'spend': spend, 'shifts': shifts, 'staff': staff, 'companies': companies, 'fixedExp': fixed, 'permits': permits}
seed = {'v': 2, 'shop': {'name': 'حلويات روشان — نسخة تجريبية', 'demoV': 4}, 'lists': lists, 'data': data,
        'biz': {'shares': {'عبدالله مسفر': 25, 'عبدالله هادي': 25, 'مسعود صالح': 25, 'مهدي حمد': 25}}}
json.dump(seed, open('scripts/demo-seed.json', 'w'), ensure_ascii=False)
s = sum(x['cash'] + x['mada'] + x['madaDriver'] + sum(x['bank'].values()) for x in days)
print('slips', len(days), 'sales in saved slips', s, 'spend rows', len(spend))
