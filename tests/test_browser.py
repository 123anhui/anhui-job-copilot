"""Run with local server: python -m http.server 8765. Synthetic test records only."""
import json, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/',wait_until='networkidle')
    assert 0 < page.locator('.job').count()<=25
    page.locator('[data-filter=all]').click()
    assert page.locator('.job').count()==30
    page.fill('#cvEn','Reviewed commercial contracts during internship.\nConducted legal research.\nPython data analysis project.')
    page.fill('#cvZh','实习中审核合同。\n开展法律研究。\nPython数据分析项目。')
    page.click('#analyzeCv')
    assert page.locator('#profileResults blockquote').count()==3
    page.fill('#jdText','Contract review, legal research, Python, AML')
    page.fill('#extraFacts','AML coursework')
    page.click('#matchJd')
    assert '75 / 100' in page.locator('#matchResults').inner_text()
    page.click('#tailorCv')
    assert page.locator('#tailorResults textarea').count()==2
    assert 'ROLE-RELEVANT' in page.locator('#tailorResults textarea').nth(1).input_value()
    page.locator('.select').first.check()
    page.click('#approveBtn');page.click('#confirm')
    assert page.locator('.ledger-item').count()==1
    page.locator('[data-stage]').first.select_option(label='面试')
    assert page.locator('[data-stage]').first.input_value()=='面试'
    page.reload(wait_until='networkidle')
    assert page.locator('[data-stage]').first.input_value()=='面试'
    assert page.locator('#cvEn').input_value()==''
    # Stress test, no generated records written to real dataset or published.
    start=time.time()
    page.evaluate("""() => { const records=Array.from({length:30000},(_,i)=>({title:'Synthetic test role '+i,company:'Synthetic fixture',location:'Shanghai',source:'https://example.invalid/test/'+i,jd:'Contract review, AML, legal research, English, project management, data analysis.'}));mergeJobs(records,'imported');document.getElementById('cvEn').value='Legal research, contract review, English';updateScores(); }""")
    duration=time.time()-start
    assert int(page.locator('#resultCount').inner_text())>=30000
    assert page.locator('.job').count()==30
    page.click('#nextPage');assert '第 2 /' in page.locator('#pager').inner_text()
    page.fill('#search','Synthetic test role 29999');assert page.locator('#resultCount').inner_text()=='1'
    assert not errors, errors
    print(f'PASS: browser CV, score, dual-language drafts, shortlist, progress persistence, default private CV, 30k synthetic load/score/pagination/search ({duration:.2f}s)')
    page.set_viewport_size({'width':390,'height':844});page.reload(wait_until='networkidle')
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    print('PASS: mobile viewport no horizontal overflow')
    browser.close()
