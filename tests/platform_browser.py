from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    page=b.new_page(viewport={'width':1200,'height':900},accept_downloads=True)
    errs=[]
    page.on('pageerror',lambda x:errs.append(str(x)))
    page.goto((root/'index.html').as_uri()+'#all')
    assert page.locator('#v2Stats .panel').count()==6
    assert '1805' in page.locator('#v2Stats').inner_text()
    assert page.locator('#v2Gaps .v2-row').count()==19
    page.select_option('#v2GapMode','dimension')
    assert page.locator('#v2Gaps .v2-row').count()==18
    assert page.locator('#v2Trend svg').count()==1
    page.select_option('#v2CountryA','TWN')
    assert '台湾' in page.locator('#v2Trend').inner_text()
    page.fill('#v2p-name','test profile')
    page.click('#v2Save')
    assert '已保存' in page.locator('#v2ProfileStatus').inner_text()
    page.reload()
    assert page.input_value('#v2p-name')=='test profile'
    page.click('#v2Snapshot')
    page.click('#v2Restore')
    assert '已恢复' in page.locator('#v2ProfileStatus').inner_text()
    page.select_option('#v2WageCity','seattle')
    page.select_option('#v2WagePct','p50')
    page.click('#v2WageApply')
    assert page.locator('#fcForms .fc-card').first.locator('[data-k=salary]').input_value()=='167280'
    page.click('#v2Clear')
    assert page.input_value('#v2p-name')==''
    with page.expect_download() as dl: page.click('#v2HistoryCSV')
    assert dl.value.suggested_filename=='wdi-history.csv'
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errs,errs
    b.close()
    print('V2 browser tests passed')
