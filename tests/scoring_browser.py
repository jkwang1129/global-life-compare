from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    page=b.new_page(viewport={'width':1280,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'index.html').as_uri()+'#citySection')
    assert page.locator('#ctModel').input_value()=='unified'
    page.locator('#ctCountry').select_option('CHN')
    row=page.locator('#ctRanking .ct-rank').filter(has=page.locator('button[data-city=hangzhou]'))
    assert '67.94' in row.inner_text()
    page.locator('#ctA').select_option('hangzhou')
    page.locator('#ctB').select_option('melbourne')
    assert page.locator('#ctCompare .score-table tbody tr').count()==19
    assert '87.01' in page.locator('#ctCompare').inner_text()
    page.locator('button[data-city=hangzhou]').click()
    assert '国别基线 66.8' in page.locator('#ctDetail').inner_text()
    page.locator('#ctModel').select_option('legacy')
    assert '92' in row.inner_text()
    assert page.locator('#ctCompare .score-table').count()==0
    page.locator('#ctModel').select_option('unified')
    page.locator('#ctSharedMode').select_option('balance')
    assert page.locator('#glMode').input_value()=='balance'
    assert '67.94' not in row.inner_text()
    page.evaluate("GLCNavigate('globalLife19', false)")
    page.locator('#glWeights').evaluate("el=>el.closest('details').open=true")
    page.locator('#glWeights input').nth(3).fill('30')
    assert page.locator('#ctSharedMode').input_value()=='custom'
    page.evaluate("GLCNavigate('citySection', false)")
    page.locator('#ctSharedReset').click()
    assert page.locator('#glMode').input_value()=='personal'
    assert '67.94' in row.inner_text()
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    b.close()
    print('PASS: default model, legacy mode, shared presets and custom weights, source contributions, mobile')
