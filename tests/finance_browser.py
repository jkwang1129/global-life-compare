from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch()
    page=b.new_page(viewport={'width':1000,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.set_content((ROOT/'index.html').read_text(encoding='utf-8'))
    page.evaluate("GLCNavigate('all', false)")
    cards=page.locator('#fcForms .fc-card')
    assert cards.count()==2
    a=cards.nth(0); z=cards.nth(1)
    assert a.locator('[data-k=city] option').count()==63
    assert '50,120' in a.locator('[data-result]').inner_text()
    assert '52,497.5' in z.locator('[data-result]').inner_text()
    assert '币种不同' in page.locator('#fcComparison').inner_text()
    for card,fx in [(a,'4.7'),(z,'4.1')]:
        card.locator('details').last.evaluate('(el)=>el.open=true')
        card.locator('[data-k=fx]').fill(fx)
    assert 'CNY' in page.locator('#fcComparison').inner_text()
    a.locator('[data-action=rent]').click()
    assert a.locator('[data-k=rent]').input_value()=='600'
    a.locator('[data-k=city]').select_option('shanghai')
    assert a.locator('[data-action=salary]').is_disabled()
    assert a.locator('[data-k=salary]').input_value()==''
    a.locator('[data-k=salary]').fill('300000')
    a.locator('[data-k=rate]').fill('25')
    a.locator('[data-k=rent]').fill('5000')
    a.locator('[data-k=period]').select_option('month')
    for k in ['food','utilities','transport','health','leisure','other']:
        a.locator('[data-k='+k+']').fill('1000')
    assert '93,000' in a.locator('[data-result]').inner_text()
    a.locator('[data-k=rent]').fill('100000')
    assert '年度赤字' in a.locator('[data-result]').inner_text()
    page.locator('#fcReset').click()
    assert '50,120' in a.locator('[data-result]').inner_text()
    with page.expect_download() as download:
        page.locator('#fcExport').click()
    assert download.value.suggested_filename=='finance-scenarios.json'
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.emulate_media(color_scheme='dark')
    assert '50,120' in a.locator('[data-result]').inner_text()
    assert not errors,errors
    b.close()
    print('PASS: finance UI, city changes, rent import, FX, manual/deficit, export, mobile and dark mode')
