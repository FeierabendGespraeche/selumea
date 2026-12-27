"""Test der Website ohne Claude und ohne Server, so wie sie auf GitHub Pages liegt. „Los" muss immer etwas bringen."""
from playwright.sync_api import sync_playwright as P
import threading,http.server,functools,pathlib,tempfile,time
WURZEL=pathlib.Path(__file__).resolve().parent.parent
BILDER=pathlib.Path(tempfile.mkdtemp(prefix='selumea-ohne-'))
h=http.server.ThreadingHTTPServer(('127.0.0.1',8125),functools.partial(type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=str(WURZEL/'docs'/'app')));threading.Thread(target=h.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch()
    for w,ht in ((1280,900),(375,800)):
        g=b.new_page(viewport={'width':w,'height':ht}); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
        g.goto('http://127.0.0.1:8125/index.html'); g.wait_for_timeout(500)
        opt=lambda:g.locator('#vs [role=option]').all_inner_texts()
        g.click('#q'); assert len(opt())>=4; print('leer',opt()); g.screenshot(path=str(BILDER/f'a_{w}.png'))
        g.keyboard.type('eine Liegemöglichkeit, die ich aufspannen kann',delay=5); v=opt(); print('tippen',v); assert v[0]=='Hängematte' and any('Baumgurte' in x for x in v); g.screenshot(path=str(BILDER/f'b_{w}.png'))
        # Los mit Umschreibung
        t=time.time(); g.keyboard.press('Enter'); g.wait_for_selector('#lr .sh'); print('Los nach ms',round((time.time()-t)*1000)); L=g.inner_text('#lt'); print(L.replace('\n',' | ')); assert L.startswith('Hängematte'); assert g.locator('#lr a').count()==4 and not g.is_visible('#vs')
        g.wait_for_timeout(200); g.screenshot(path=str(BILDER/f'c_{w}.png'),full_page=True)
        # Vorschlag für danach, dann zurück im Browser
        g.locator('[data-nx]').first.click(); g.wait_for_timeout(100); assert 'Baumgurte' in g.inner_text('#lt'); g.go_back(); g.wait_for_timeout(150); assert g.is_visible('#hm') and g.input_value('#q')=='' and not g.is_visible('#lv')
        # Pfeiltasten
        g.click('#q'); g.keyboard.type('kopfh'); g.keyboard.press('ArrowDown'); g.keyboard.press('ArrowDown'); a=g.locator('#vs [aria-selected=true]').inner_text(); g.keyboard.press('Enter'); g.wait_for_timeout(100); print('Pfeil',a); assert g.inner_text('#lt h2')==a
        # genauer, Marke, Preis
        g.fill('#q','Akkuschrauber von Bosch unter 100 Euro'); g.press('#q','Enter'); g.wait_for_timeout(100); assert g.inner_text('#lt h2')=='Bosch Akkuschrauber'; g.locator('[data-ask]').first.click(); g.wait_for_timeout(100); assert g.inner_text('#lt h2')=='Bosch Akkuschrauber 12 Volt',g.inner_text('#lt h2')
        g.click('#home'); g.wait_for_timeout(150)
        # Unbekanntes führt auch zu etwas
        g.fill('#q','Zimtsternausstecher'); g.press('#q','Enter'); g.wait_for_timeout(100); assert g.inner_text('#lt h2')=='Zimtsternausstecher'; g.click('#home'); g.wait_for_timeout(150)
        # Vorhaben und Antworten in der Liste
        g.fill('#q','Ich gehe wandern und habe schon Schuhe'); g.press('#q','Enter'); g.wait_for_timeout(200); assert '1 von 14' in g.inner_text('#lhd'),g.inner_text('#lhd')
        g.fill('#lq','Regenjacke und Rucksack habe ich schon'); g.press('#lq','Enter'); g.wait_for_timeout(150); print(g.inner_text('#say').replace('\n',' | ')); assert '3 von 14' in g.inner_text('#lhd'),g.inner_text('#lhd')
        g.fill('#lq','Ich brauche keine Wanderstöcke'); g.press('#lq','Enter'); g.wait_for_timeout(150); assert 'von 13' in g.inner_text('#lhd'); g.screenshot(path=str(BILDER/f'd_{w}.png'),full_page=True)
        g.locator('[data-su]').first.click(); g.wait_for_timeout(150); assert g.is_visible('#lr .sh')
        # alle acht Kacheln
        for i in range(8):
            g.click('#home'); g.wait_for_timeout(120); g.click(f'#vh{i}'); g.wait_for_timeout(200); ok=g.evaluate("location.hash==='#listen'") or g.is_visible('#aw'); print(i,g.inner_text('#lhd h1') if g.is_visible('#lhd') else g.inner_text('#aw h2')); assert ok
        g.locator('[data-aw]').first.click(); g.wait_for_timeout(120); assert g.inner_text('#lt h2')=='Bausteine'
        assert not er,er; assert g.evaluate('document.documentElement.scrollWidth')<=w
print('Alles in Ordnung. Bilder:',BILDER)
