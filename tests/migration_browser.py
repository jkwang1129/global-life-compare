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
    assert page.locator('#mgList button').count()==19
    page.locator('#mgType').select_option('direct')
    assert page.locator('#mgList button').count()==2
    page.locator('#mgType').select_option('all')
    page.locator('#mgSearch').fill('SMC')
    assert page.locator('#mgList button').count()==1
    page.locator('#mgList button').first.click()
    page.locator('#mgDetail [data-check="0"]').select_option('yes')
    assert '1 / 6' in page.locator('#mgDetail').inner_text()
    page.locator('#mgClearChecks').click()
    assert '0 / 6' in page.locator('#mgDetail').inner_text()
    page.locator('#mgSwap').click()
    assert page.locator('#mgA').input_value()=='AUS'
    assert '澳大利亚' in page.locator('#mgCompare').inner_text()
    assert '31 月' in page.locator('#mgTimeline').inner_text()
    page.locator('#mgp-job').fill('40')
    assert '警告' in page.locator('#mgTimeline').inner_text()
    page.locator('#mgp-job').fill('-1')
    assert '整数月份' in page.locator('#mgTimeline').inner_text()
    page.locator('#mgPlanReset').click()
    assert '31 月' in page.locator('#mgTimeline').inner_text()
    with page.expect_download() as dl:
        page.locator('#mgExport').click()
    assert dl.value.suggested_filename=='migration-pathways.json'
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.emulate_media(color_scheme='dark')
    assert page.locator('#mgTimeline').is_visible()
    assert not errors,errors
    browser.close()
