"""Regenerate a self-contained offline index.html; Python standard library only."""
from pathlib import Path
import json
import math
ROOT=Path(__file__).resolve().parents[1]
data=json.loads((ROOT/'data/indicators.json').read_text(encoding='utf-8'))
assert len(data['countryCodes'])==19 and len(set(data['countryCodes']))==19
assert len(set(m['id'] for m in data['metrics']))==len(data['metrics'])
assert set(m['dimension'] for m in data['metrics'])==set(range(18))
for m in data['metrics']:
    assert set(m['observations'])==set(data['countryCodes'])
    assert all(s in data['sources'] for s in m['sources'])
    for v in m['observations'].values():
        if v is not None:
            assert type(v['value']) in (int,float) and math.isfinite(v['value']) and v['source'] in m['sources'] and v['source'] in data['sources'] and v['year'] and v['reference'] and v['status'] in ('verified','derived')
html=(ROOT/'src/index.template.html').read_text(encoding='utf-8')
assert html.count('__INDICATOR_DATA__')==html.count('__EVIDENCE_JS__')==1
payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html.replace('__INDICATOR_DATA__',payload).replace('__EVIDENCE_JS__',(ROOT/'src/evidence.js').read_text(encoding='utf-8'))
cities=json.loads((ROOT/'data/cities.json').read_text(encoding='utf-8'))
ids={c['id'] for c in cities['cities']}
assert len(ids)==len(cities['cities']) and {c['country'] for c in cities['cities']}==set(data['countryCodes'])
assert len(cities['dimensions'])==6 and all(len(c['scores'])==6 and all(1<=v<=5 for v in c['scores']) for c in cities['cities'])
assert len({m['id'] for m in cities['metrics']})==len(cities['metrics'])
for m in cities['metrics']:
    assert set(m['observations'])==ids
    assert m['source'] is None or m['source'] in cities['sources']
    assert set(m['applicableCountries']) <= set(data['countryCodes'])
    assert all(v is None or next(c['country'] for c in cities['cities'] if c['id']==k) in m['applicableCountries'] for k,v in m['observations'].items())
    for v in m['observations'].values():
        if v is not None:
            assert isinstance(v['value'],(int,float)) and v['source'] in cities['sources'] and v['period'] and v['scope'] and v['reference']
assert html.count('__CITY_DATA__')==html.count('__CITY_JS__')==1
city_payload=json.dumps(cities,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html.replace('__CITY_DATA__',city_payload).replace('__CITY_JS__',(ROOT/'src/cities.js').read_text(encoding='utf-8'))
finance=json.loads((ROOT/'data/finance.json').read_text(encoding='utf-8'))
assert finance['version']=='1.3.0'
assert set(finance['currency'])==set(data['countryCodes'])
assert set(finance['salary']) <= ids and set(finance['examples']) <= ids
assert set(finance['rentIds']) <= {m['id'] for m in cities['metrics']}
assert set(finance['tax']) <= set(data['countryCodes'])
for b in finance['salary'].values():
    assert b['year'] and b['source'].startswith('https://') and len(b['roles'])==3
    assert len(b['values'])==3 and all(len(row)==3 and row==sorted(row) and all(x>0 for x in row) for row in b['values'])
for t in finance['tax'].values():
    assert t['brackets'][-1][0] is None and all(0<=rate<=1 for _,rate in t['brackets'])
    caps=[cap for cap,_ in t['brackets'][:-1]]
    assert caps==sorted(set(caps)) and 0<=t['levyRate']<=1
assert html.count('__FINANCE_DATA__')==html.count('__FINANCE_JS__')==1
finance_payload=json.dumps(finance,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html.replace('__FINANCE_DATA__',finance_payload).replace('__FINANCE_JS__',(ROOT/'src/finance.js').read_text(encoding='utf-8'))
assert html.count('__LIFETIME_JS__')==1
html=html.replace('__LIFETIME_JS__',(ROOT/'src/lifetime.js').read_text(encoding='utf-8'))
migration=json.loads((ROOT/'data/migration.json').read_text(encoding='utf-8'))
assert migration['version']=='1.5.0'
assert len(migration['routes'])==len(data['countryCodes'])
assert {r['code'] for r in migration['routes']}==set(data['countryCodes'])
for route in migration['routes']:
    assert route['checks'] and route['links']
    assert route['months'] is None or (isinstance(route['months'],int) and route['months']>0)
    assert all(s['url'].startswith('https://') for s in route['links'])
assert html.count('__MIGRATION_DATA__')==html.count('__MIGRATION_JS__')==1
migration_payload=json.dumps(migration,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html.replace('__MIGRATION_DATA__',migration_payload).replace('__MIGRATION_JS__',(ROOT/'src/migration.js').read_text(encoding='utf-8'))
assert html.count('__STRESS_JS__')==1
html=html.replace('__STRESS_JS__',(ROOT/'src/stress.js').read_text(encoding='utf-8'))
history=json.loads((ROOT/'data/history.json').read_text(encoding='utf-8'))
market=json.loads((ROOT/'data/market.json').read_text(encoding='utf-8'))
assert history['version']==market['version']=='2.0.0'
for key,series in history['series'].items():
    assert key in {m['id'] for m in data['metrics']}
    assert set(series['points'])==set(data['countryCodes'])-{'TWN'}
    assert series['url'].startswith('https://')
    for points in series['points'].values():
        for year,value in points.items():
            assert year.isdigit() and 2000<=int(year)<=2100
            assert type(value) in (int,float) and series['min']<=value<=series['max']
for series in market['series']:
    assert series['url'].startswith('https://') and series['primary'].startswith('https://')
    assert len({r['city'] for r in series['rows']})==len(series['rows'])
    for row in series['rows']:
        assert row['city'] in ids
        vals=[row[k] for k in ('p25','p50','p75','p90')]
        assert vals==sorted(vals) and all(type(v) in (int,float) and v>0 for v in vals)
for token,obj in [('__HISTORY_DATA__',history),('__MARKET_DATA__',market)]:
    assert html.count(token)==1
    html=html.replace(token,json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
assert html.count('__PLATFORM_JS__')==1
html=html.replace('__PLATFORM_JS__',(ROOT/'src/platform.js').read_text(encoding='utf-8'))
for token,path in [('__LAYOUT_SHELL__','src/layout-shell.html'),('__OVERVIEW__','src/overview.html'),('__LAYOUT_CSS__','src/layout.css'),('__NAVIGATION_JS__','src/navigation.js')]:
    assert html.count(token)==1
    html=html.replace(token,(ROOT/path).read_text(encoding='utf-8'))
assert html.count('__SCORE_JS__')==1
html=html.replace('__SCORE_JS__',(ROOT/'src/scoring.js').read_text(encoding='utf-8'))
assert html.count('__SOCIAL_JS__')==1
assert len(data['socialIntegration']['dimensions'])==8 and sum(m[1] for m in data['socialIntegration']['dimensions'])==100
html=html.replace('__SOCIAL_JS__',(ROOT/'src/social.js').read_text(encoding='utf-8'))
for token,path in [('__RELIABILITY_SECTION__','src/reliability.html'),('__RELIABILITY_JS__','src/reliability.js')]:
    assert html.count(token)==1
    html=html.replace(token,(ROOT/path).read_text(encoding='utf-8'))
(ROOT/'index.html').write_text(html,encoding='utf-8')
print('Built index.html')
