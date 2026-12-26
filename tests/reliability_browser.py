from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'index.html').as_uri()+'#reliabilitySection')
    assert page.locator('#reliabilitySection').is_visible()
    assert page.locator('main > section.section:visible').count()==1
    assert page.locator('#rbRanking tbody tr').count()==19
    assert page.locator('#rbEvidenceStats').inner_text()
    assert page.locator('#rbPair').inner_text()
    page.locator('#rbModel').select_option('city')
    assert page.locator('#rbRanking tbody tr').count()==63
    page.locator('#rbDelta').fill('0')
    assert '5' in page.locator('#rbStats .big').first.inner_text()
    page.locator('#rbAll').click()
    assert '不生成' in page.locator('#rbEvidenceStatus').inner_text()
    page.locator('#rbDefault').click()
    assert page.locator('#rbEvidenceRanking tbody tr').count()==5
    with page.expect_download() as dl:
        page.locator('#rbExport').click()
    import json
    data=json.loads(Path(dl.value.path()).read_text())
    assert data['scenarioCount']==5 and len(data['ranking'])==63
    page.evaluate("GLCNavigate('globalLife19', false)")
    page.locator('#glMode').select_option('career')
    page.evaluate("GLCNavigate('reliabilitySection', false)")
    assert page.locator('#rbRanking tbody tr').count()==63
    assert page.locator('#rbPair').inner_text()
    for width in [375,320]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    b.close()
    print('PASS: reliability routing, weight/model changes, strict evidence gates, JSON export and mobile layout')
