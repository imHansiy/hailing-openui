from playwright.sync_api import sync_playwright
import os,pathlib
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--disable-gpu'])
    page=b.new_page(viewport={'width':630,'height':830})
    page.on('pageerror',lambda e:print(str(e)[:110]))
    page.on('console',lambda msg: print(msg.text[:150]) if msg.type=='error' else None)
    page.goto(pathlib.Path('tests/mock.html').resolve().as_uri())
    page.set_default_timeout(6500)
    frame=page.frame_locator('iframe')
    for btn,target in zip(['用电试算','购物清单','开销趋势','原生组合'],['170.64','番茄','明细','周六']):
        page.get_by_text(btn,exact=True).click()
        frame.get_by_text(target).first.wait_for()
        print('OK',btn,page.locator('iframe').bounding_box()['height'])
    b.close()
