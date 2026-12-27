from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from http.server import ThreadingHTTPServer
from threading import Thread
import server
from test_app import Mock
mock=ThreadingHTTPServer(('127.0.0.1',0),Mock)
app=ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
app.settings=server.Settings(f'http://127.0.0.1:{mock.server_port}/v1','mock','not-a-real-key')
for s in (app,mock):Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{app.server_port}')
 expect(page.locator('#aiBadge')).to_have_text('AI 已配置 · 不自动发送')
 assert page.evaluate('document.documentElement.scrollWidth')<=390
 page.get_by_role('button',name='试用一条示例').click()
 page.get_by_role('button',name='保存笔记',exact=True).click()
 expect(page.locator('#count')).to_have_text('1 条')
 expect(page.locator('#prediction')).to_be_disabled()
 page.locator('#outcome').select_option('no')
 page.locator('#result').fill('示例：没有收到初筛。')
 page.locator('#saveReview').click()
 expect(page.locator('#score')).to_have_text('0.360')
 page.get_by_role('button',name='请 AI 复核').click()
 assert not hasattr(mock,'received')
 page.locator('#preview').fill('发送内容可由用户删改')
 page.locator('#sendAI').click()
 expect(page.locator('#reply')).to_have_text('一个替代解释')
 assert mock.received[2]['messages'][1]['content']=='发送内容可由用户删改'
 page.reload();expect(page.locator('#count')).to_have_text('1 条')
 with page.expect_download() as dl:page.locator('#export').click()
 path=dl.value.path()
 page.get_by_role('button',name='删除：我应该优先投质量数字化岗位吗？').count()
 page.once('dialog',lambda d:d.accept());page.locator('.del').click()
 expect(page.locator('#count')).to_have_text('0 条')
 page.locator('#importFile').set_input_files(path)
 expect(page.locator('#count')).to_have_text('1 条')
 page.close()
 offline=browser.new_page(viewport={'width':1150,'height':960})
 offline.goto(Path('判断力笔记-离线版.html').resolve().as_uri())
 offline.locator('#sample').click();offline.get_by_role('button',name='保存笔记',exact=True).click()
 expect(offline.locator('#count')).to_have_text('1 条')
 offline.get_by_role('button',name='请 AI 复核').click()
 expect(offline.locator('#configStatus')).to_contain_text('独立离线版')
 assert not errors,errors
 browser.close()
print('Chromium: mobile layout, save/reload, immutable forecast, review/score, JSON export/import, deletion, offline HTML and opt-in dummy API all passed')
