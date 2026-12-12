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
    cards=page.locator('#stForms .st-card')
    assert cards.count()==2
    a,b=cards.nth(0),cards.nth(1)
    assert '墨尔本' in a.locator('[data-st-title]').inner_text()
    assert '奥克兰' in b.locator('[data-st-title]').inner_text()
    assert '8,214,581' in a.locator('[data-st-result]').inner_text()
    page.locator('#stPreset').select_option('none')
    assert '8,452,281' in a.locator('[data-st-result]').inner_text()
    page.locator('#stPreset').select_option('compound')
    assert a.locator('fieldset').count()==4
    assert '4,514,799' in a.locator('[data-st-result]').inner_text()
    a.locator('[data-st-toggle=market]').uncheck()
    assert a.locator('fieldset').count()==3
    a.locator('[data-kind=unemployment] [data-st=months]').fill('0')
    assert '持续月数' in a.locator('[data-st-result]').inner_text()
    assert page.locator('#stCSV').is_disabled()
    a.locator('[data-kind=unemployment] [data-st=months]').fill('12')
    assert page.locator('#stCSV').is_enabled()
    page.locator('#stMetric').select_option('loss')
    assert page.locator('#stCompare svg').count()==2
    page.locator('#stAge').fill('36')
    assert '36 岁' in page.locator('#stAgeLabel').inner_text()
    assert '裁员与失业' in page.locator('#stDetails').inner_text()
    a.locator('.st-evidence summary').click()
    assert '核心医疗服务资格覆盖率' in a.locator('.st-evidence').inner_text()
    page.locator('#stImport').click()
    assert a.locator('fieldset').count()==3
    for id,name in [('stExport','stress-scenarios.json'),('stCSV','stress-years.csv')]:
        with page.expect_download() as dl:
            page.locator('#'+id).click()
        assert dl.value.suggested_filename==name
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.emulate_media(color_scheme='dark')
    assert page.locator('#stCompare svg').count()==2
    assert not errors,errors
    browser.close()
    print('PASS: stress UI, presets, multi-events, validation, chart, evidence, imports, exports and mobile')
