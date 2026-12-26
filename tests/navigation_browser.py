from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    url = (root / 'index.html').as_uri()
    page.goto(url)
    assert page.locator('#overview').is_visible()
    assert page.locator('main > section.section:visible').count() == 1
    assert page.locator('.app-entry').count() == 6
    assert page.locator('.app-sidebar').is_visible()
    page.locator('.app-entry[href="#financeSection"]').click()
    assert page.locator('#financeSection').is_visible()
    assert not page.locator('#overview').is_visible()
    assert page.locator('.app-nav a[aria-current=page]').get_attribute('data-route') == 'financeSection'
    card = page.locator('#fcForms .fc-card').first
    card.locator('[data-k=salary]').fill('123456')
    page.locator('.app-nav a[data-route="citySection"]').click()
    assert page.locator('#citySection').is_visible()
    page.go_back()
    assert page.locator('#financeSection').is_visible()
    assert card.locator('[data-k=salary]').input_value() == '123456'
    page.go_forward()
    assert page.locator('#citySection').is_visible()
    page.locator('#ctDetail button[data-national]').click()
    assert page.locator('#globalLife19').is_visible()
    page.locator('#glCompare button[data-evidence-dim]').first.click()
    assert page.locator('#evidence').is_visible()
    assert page.locator('.app-nav-research').get_attribute('open') is not None
    page.goto(url+'#historySection')
    assert page.locator('#historySection').is_visible()
    assert not page.locator('#profileSection').is_visible()
    assert not page.locator('#v2Stats').is_visible()
    assert page.locator('main > section.section:visible').count() == 1
    page.locator('.app-profile-link').click()
    assert page.locator('#profileSection').is_visible()
    assert not page.locator('#historySection').is_visible()
    page.goto(url+'#platformSection')
    assert page.locator('#v2Stats').is_visible()
    assert not page.locator('#marketSection').is_visible()
    page.goto(url+'#all')
    assert page.locator('main > section.section:visible').count() == 14
    for width in [375, 320]:
        page.set_viewport_size({'width': width, 'height': 850})
        page.goto(url+'#overview')
        assert page.locator('#appNavSelect').is_visible()
        assert not page.locator('.app-sidebar').is_visible()
        for route in ['overview','globalLife19','reliabilitySection','citySection','financeSection','migrationSection','lifetimeSection','stressSection','evidence','historySection','marketSection','platformSection','profileSection']:
            page.select_option('#appNavSelect', route)
            assert page.locator('#'+route).is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,route,page.evaluate('document.documentElement.scrollWidth'))
    page.emulate_media(color_scheme='dark')
    assert page.locator('#profileSection').is_visible()
    assert not errors, errors
    browser.close()
    print('Navigation, deep links, browser history, module state, mobile layouts and dark mode passed')
