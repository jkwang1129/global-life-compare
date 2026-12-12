from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={'width':1000,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.set_content((ROOT/'index.html').read_text(encoding='utf-8'))
    page.evaluate("GLCNavigate('all', false)")
    cards=page.locator('#lfForms .lf-card')
    assert cards.count()==2
    a,b=cards.nth(0),cards.nth(1)
    assert a.locator('[data-life=city] option').count()==63
    assert a.locator('[data-life=net]').input_value()=='79520'
    assert '200,980' in a.locator('[data-life-result]').inner_text()
    assert '197,300' in b.locator('[data-life-result]').inner_text()
    assert page.locator('#lfComparison svg').count()==2
    for card,fx in [(a,'4.7'),(b,'4.1')]:
        card.locator('details').last.evaluate('(el)=>el.open=true')
        card.locator('[data-life=fx]').fill(fx)
    assert page.locator('#lfComparison svg').count()==1
    assert 'CNY' in page.locator('#lfComparison').inner_text()
    page.locator('#lfMetric').select_option('cumFree')
    assert page.locator('#lfComparison svg').count()==1
    page.locator('#lfAge').fill('65')
    assert '65 岁' in page.locator('#lfAgeLabel').inner_text()
    a.locator('[data-life=retire]').fill('60')
    assert '35 / 25' in a.locator('[data-life-result]').inner_text()
    a.locator('[data-life=sleep]').fill('24')
    assert '时间预算超过' in a.locator('[data-life-result]').inner_text()
    assert page.locator('#lfAge').is_disabled()
    page.locator('#lfReset').click()
    assert '200,980' in a.locator('[data-life-result]').inner_text()
    a.locator('[data-life=city]').select_option('shanghai')
    assert a.locator('[data-life=net]').input_value()==''
    page.locator('#lfImport').click()
    assert a.locator('[data-life=net]').input_value()=='79520'
    for id,name in [('lfExport','lifetime-scenarios.json'),('lfCSV','lifetime-years.csv')]:
        with page.expect_download() as dl:
            page.locator('#'+id).click()
        assert dl.value.suggested_filename==name
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.emulate_media(color_scheme='dark')
    assert page.locator('#lfComparison svg').count()>0
    assert not errors,errors
    browser.close()
    print('PASS: lifetime UI import, city selection, comparison, chart, slider, validation, downloads, responsive and dark mode')
