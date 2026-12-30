# python3 -m http.server 4190 -d dist  /  CHROME=/path/to/chromium python3 qa-jade.py
from playwright.sync_api import sync_playwright
import os,time
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 g=b.new_page(viewport=dict(width=950,height=664),has_touch=True);g.route('https://**/*',lambda r:r.abort())
 g.on('console',lambda m:print(m.text[:200],flush=True));g.on('pageerror',lambda e:print(e,flush=True))
 def shot(n):
  g.wait_for_timeout(950);g.screenshot(path='proof/'+n+'.jpg',quality=91,timeout=40000);print(n,round(time.monotonic()-t,1),flush=True)
 def click(t):g.get_by_role("button",name=t,exact=True).first.click()
 t=time.monotonic();url='http://127.0.0.1:4190/'
 g.goto(url+'?jade');g.wait_for_selector('nav button');shot('web')
 click('绘瓷');g.locator('select').first.select_option(label='梅花');g.locator('input[type=color]').first.fill('#a72f32');g.mouse.click(310,407);shot('paint')
 click('撤销');shot('undo');click('重做');click('环看')
 g.mouse.move(480,310);g.mouse.down();g.mouse.move(148,310,steps=3);g.mouse.up();shot('other')
 click('归位');click('塑形');click('饮水');click('施釉');g.get_by_title('梅子青').click();shot('pose')
 click('存档');g.wait_for_timeout(900);g.reload();g.wait_for_selector('nav button');shot('reload')
 g.mouse.move(311,377);g.mouse.wheel(0,-380);shot('detail')
 click('归位');click('藏阁');g.wait_for_timeout(1600);shot('room')
 for name in ['模型','透明图','海报','备份']:
  with g.expect_download(timeout=40000) as dl:click(name)
  print(name,os.path.getsize(dl.value.path()),flush=True)
 click('候火');g.wait_for_timeout(1500);shot('oven');click('点火');g.wait_for_timeout(7200);shot('heat');g.wait_for_timeout(17300);shot('result')
 click('塑形');g.set_viewport_size(dict(width=390,height=780));click('绘瓷');g.locator('select').first.select_option(label='莲花');g.touchscreen.tap(232,241);shot('mobile')
 g.set_viewport_size(dict(width=950,height=664));click('入画 →');g.wait_for_selector('#sculpt');g.wait_for_timeout(4400);shot('story')
 g.goto(url+'?kiln');g.wait_for_selector('#load',state='detached');click('修坯');click('瓶');click('削薄');click('晾坯');shot('wheel')
 g.evaluate("""localStorage.setItem('tide.workshop',JSON.stringify({pot:{phase:3,r:Array(51).fill(.71),height:1.4,heat:1,quality:.76,base:0,marks:[],stops:[]}}))""")
 g.goto(url+'?kiln');g.wait_for_selector('#load',state='detached');g.wait_for_timeout(3600);shot('map');click('纸灯渡');g.wait_for_timeout(2800);shot('pier')
