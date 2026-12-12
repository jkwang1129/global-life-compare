from pathlib import Path
from playwright.sync_api import sync_playwright
import json
r=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox']);page=b.new_page(viewport={'width':1000,'height':900},accept_downloads=True); errs=[];page.on('pageerror',lambda x:errs.append(str(x)))
 page.set_content((r/'index.html').read_text());page.evaluate("GLCNavigate('all', false)");page.wait_for_selector('#ctRanking .ct-rank'); assert page.locator('#glRanking .glrank').count()==19
 assert page.locator('#ctA option').count()==63
 assert '63' in page.locator('#ctCount').inner_text();assert page.locator('#ctRanking .ct-rank').count()==12
 page.locator('#ctNext').click();assert '2/6' in page.locator('#ctCount').inner_text();page.locator('#ctPrev').click()
 page.locator('#ctCountry').select_option('AUS');assert page.locator('#ctRanking .ct-rank').count()==6
 page.locator('#ctSearch').fill('Melbourne');assert page.locator('#ctRanking .ct-rank').count()==1
 page.locator('#ctRanking button[data-city="melbourne"]').click();assert '600' in page.locator('#ctDetail').inner_text()
 page.locator('#ctDetail button[data-use="B"]').click();assert page.locator('#ctB').input_value()=='melbourne';page.locator('#ctB').select_option('sydney');assert '780' in page.locator('#ctCompareEvidence').inner_text()
 page.locator('#ctSwap').click();assert page.locator('#ctA').input_value()=='sydney';page.locator('#ctB').select_option('auckland');assert '不适用' in page.locator('#ctCompareEvidence').inner_text()
 page.locator('#ctModel').select_option('legacy');page.locator('#ctPreset').select_option('career');page.locator('#ctPreset').select_option('personal');page.locator('#ctWeights').evaluate("el=>el.closest('details').open=true");page.locator('#ctWeights input').first.fill('50');assert page.locator('#ctPreset').input_value()=='custom';page.locator('#ctReset').click();assert page.locator('#ctPreset').input_value()=='personal';page.locator('#ctModel').select_option('unified')
 for val in page.locator('#ctMetric option').evaluate_all('(els)=>els.map(e=>e.value)'):
  page.locator('#ctMetric').select_option(val);assert page.locator('#ctMetricDetail .notice').count()==1
 page.locator('#ctMetric').select_option('swe_jobs');assert '尚未采集' in page.locator('#ctMetricDetail').inner_text()
 page.locator('#ctMetric').select_option('au_unit_rent');assert page.locator('#ctMetricDetail .ev-obs').count()==6
 page.locator('#ctMetricSort').select_option('high');assert '悉尼' in page.locator('#ctMetricDetail .ev-obs').first.inner_text()
 for id in ['ctCsv','ctExport']:
  with page.expect_download() as event:page.locator('#'+id).click()
  assert event.value.suggested_filename
 page.locator('#ctDetail button[data-national]').click();assert page.locator('#glA').input_value()=='8'
 page.locator('#ctSearch').fill('不存在的城市');assert '没有符合' in page.locator('#ctRanking').inner_text()
 page.locator('#ctSearch').fill('');page.locator('#ctCountry').select_option('all');page.locator('#ctLanguage').select_option('5');assert page.locator('#ctRanking .ct-rank').count()>0;page.locator('#ctLanguage').select_option('all')
 page.locator('#ctWeights').evaluate("el=>el.closest('details').open=false");page.locator('#citySection').scroll_into_view_if_needed();page.evaluate("document.getElementById('citySection').scrollIntoView()")
 page.locator('#ctA').select_option('melbourne');page.locator('#ctB').select_option('sydney');page.evaluate("document.getElementById('ctCompareHead').scrollIntoView()")
 for width in [375,320]:
  page.set_viewport_size({'width':width,'height':850});assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),(width,page.evaluate('document.documentElement.scrollWidth'))
 page.emulate_media(color_scheme='dark');assert page.locator('#ctRanking .ct-rank').count()>0
 assert not errs,errs
 print('PASS: city filters, pagination, presets, comparison, 18 metrics, missing values, exports, country navigation, 320/375px, dark mode; no JS page errors')
 b.close()
