"""Regenerate a self-contained offline index.html; Python standard library only."""
from pathlib import Path
import json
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
            assert isinstance(v['value'],(int,float)) and v['source'] in data['sources'] and v['year'] and v['reference']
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
(ROOT/'index.html').write_text(html,encoding='utf-8')
print('Built index.html')
