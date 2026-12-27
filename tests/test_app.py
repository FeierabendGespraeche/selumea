"""Test der App mit simulierten Antworten von Claude. Bricht bei Fehlern auf der Seite ab."""
from playwright.sync_api import sync_playwright as P
import threading,http.server,functools,pathlib,tempfile
WURZEL=pathlib.Path(__file__).resolve().parent.parent
BILDER=pathlib.Path(tempfile.mkdtemp(prefix='selumea-'))
h=http.server.ThreadingHTTPServer(('127.0.0.1',8124),functools.partial(type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=str(WURZEL/'docs'/'app')));threading.Thread(target=h.serve_forever,daemon=True).start()
MOCK=r"""(()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));window.LOG=[];const store={};let cbs=[];
const L=(p,b,h,o,e,c,a,z,m,f,u)=>JSON.stringify({produkt:p,marke:b,haendler:h,ort:o,preis_eur:e,versand_eur:c,tage_min:a,tage_max:z,bewertung:4.4,anzahl:120,merkmale:m,farbe:f,gewicht_kg:1.2,url:u,passt:'Lässt sich zwischen zwei Bäumen aufspannen',hinweis:''});
const s=async(p,o={})=>{LOG.push(p);if(p.startsWith('Zeichne')){await W(100);return{text:'<svg viewBox="0 0 120 90"><path d="M10 25Q60 85 110 25Q60 65 10 25z" fill="#C0FFEE"/><path d="M10 25Q60 85 110 25Q60 72 10 25z" fill="#B0E0D0"/><path d="M4 20l6 5M116 20l-6 5" stroke="#444" stroke-width="2"/></svg>'}}
 const g=p.includes('Geschäfte mit Filiale')?'eck':p.includes('AliExpress, Temu')?'fern':'eu';await W(g==='eck'?300:700);
 const T={eck:['Ich habe gesucht {nicht json}. ',L('Hängematte Fashion Baumwolle 70x200','','Hornbach','Wien',23.99,0,0,0,['Baumwolle'],'#3f8f4f','https://example.com/1'),L('Hängematte Mexico bunt','Siesta','Hornbach','Wien',23.99,null,1,2,['Baumwolle','bunt'],'#c8503a','https://example.com/2')],eu:[L('Camping-Hängematte','AnorTrek','Amazon.de','Deutschland',19.15,0,2,2,['ultraleicht','mit Gurten'],'#1f6a78','https://example.com/3'),L('Hängematte <b>mit</b> Netz','Naturefun','Amazon.de','Deutschland',31.61,0,3,4,['mit Moskitonetz','ultraleicht'],'#6b7046','javascript:alert(1)'),L('Ohne Preis','X','Shop','DE',null,null,null,null,[],null,'')],fern:[L('Fallschirm-Hängematte','','AliExpress','China',9.8,1.99,10,18,['ultraleicht'],'#2f7fb5','https://example.com/5')]}[g];
 let t='';for(const l of T){t+=l+'\n';o.onText&&o.onText({text:t,delta:l});await W(60)}return{text:t,truncated:false,sources:[]}};
s.limits=async()=>({webSearch:true});
s.json=async(p,o)=>{LOG.push(p);await W(250);const m=(p.match(/Nachricht des Kunden: \"\"\"([\s\S]*?)\"\"\"/)||[])[1]||'';
 if(!m)return{suche:'Regenjacke zum Wandern',verstanden:'Leicht und wasserdicht.',begriffe:['Hardshell'],auch:['Poncho'],merkmale:['leicht'],verfeinern:['mit Kapuze']};
 if(/wandern/.test(m)&&!/habe schon eine Hose/.test(m))return{art:'liste',titel:'Wandern im Winter',bis:'2027-01-06',antwort:'Für eine Winterwanderung brauchst du vor allem warme Schichten.',frage:'Hast du schon Rucksack und Regenschutz?',antworten:['Rucksack habe ich','Ich habe schon eine Hose','Ich fange bei null an'],gruppen:[{name:'Kleidung',dinge:[{name:'Wanderschuhe',warum:'Halt',wichtig:true,habe:true,suche:'x'},{name:'Wanderhose',warum:'Warm und trocken',wichtig:true,habe:false,suche:'Wanderhose Winter'},{name:'Regenjacke',warum:'Schutz bei Schnee und Regen',wichtig:true,habe:false,suche:'Regenjacke zum Wandern'}]},{name:'Sicherheit',dinge:[{name:'Erste-Hilfe-Set',warum:'Für Blasen und kleine Wunden',wichtig:true,habe:false,suche:'Erste-Hilfe-Set Wandern'},{name:'Stirnlampe',warum:'Es wird früh dunkel',wichtig:false,habe:false,suche:'Stirnlampe'}]},{name:'Gepäck',dinge:[{name:'Rucksack',warum:'20 bis 30 Liter reichen',wichtig:true,habe:false,suche:'Tagesrucksack'},{name:'Trinkflasche',warum:'Am besten isoliert',wichtig:false,habe:false,suche:'Thermosflasche'}]}]};
 if(/Hose/.test(m)){const id=p.match(/"id":"(a\d+)","name":"Wanderhose"/)[1];return{art:'aenderung',antwort:'Hose abgehakt.',frage:'Und Handschuhe?',antworten:['Habe ich'],habe:[id,'zz'],fehlt:[],weg:[],neu:[{gruppe:'Kleidung',name:'Handschuhe',warum:'Kalte Finger',wichtig:true,suche:'Handschuhe'}],bis:null}}
 if(/etwas von Bosch/.test(m))return{art:'auswahl',frage:'Was von Bosch suchst du?',optionen:['Akkuschrauber','Bohrhammer','Geschirrspüler'],marken:['Bosch']};
 if(/kaputt/.test(m))throw{code:'invalid_json',message:'x'};
 return{art:'produkt',suche:'Hängematte',verstanden:'Du suchst etwas zum Liegen, das du zwischen zwei Punkten aufspannst.',begriffe:['Hängematte','Hammock'],auch:['Campingliege','Baumzelt'],merkmale:['Baumwolle','ultraleicht','mit Moskitonetz'],max_eur:null,bis:null,herkunft:null,oeko:null,eile:null,verfeinern:['mit Moskitonetz','für zwei Personen']}};
window.STORE=store;const D={doc:p=>({set:async v=>{store[p]=v}}),collection:c=>({onSnapshot:f=>{setTimeout(()=>f({docs:Object.entries(store).filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>({data:()=>v})),metadata:{fromCache:false}}),50);return()=>{}}})};
window.claude={use:async n=>({sample:s,db:D,user:{id:async()=>'u1'}})[n]||null}})()"""
with P() as p:
    b=p.chromium.launch()
    for w,ht in ((1280,900),(375,800)):
        g=b.new_page(viewport={'width':w,'height':ht}); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.add_init_script(MOCK)
        g.goto('http://127.0.0.1:8124/index.html'); g.wait_for_timeout(500); g.screenshot(path=str(BILDER/f'n0_{w}.png'))
        g.fill('#q','eine Liegemöglichkeit, die ich aufspannen kann'); g.press('#q','Enter'); g.wait_for_timeout(120); print('busy',g.inner_text('#th1')); g.wait_for_timeout(2500)
        g.screenshot(path=str(BILDER/f'n1_{w}.png'),full_page=True); print(g.inner_text('#lt').replace('\n',' | ')); print(g.inner_text('#board').replace('\n',' | ')[:700])
        (w<821 and g.click('#flt summary')); g.click('[id="fm-ultraleicht"]'); print('filter',g.locator('.oc').count()); g.locator('[data-mk]').first.click(); g.wait_for_timeout(100); print(g.inner_text('#toast'),g.inner_text('#nL'))
        g.click('#home'); g.wait_for_timeout(200); g.fill('#q','Ich gehe wandern und habe schon Schuhe'); g.press('#q','Enter'); g.wait_for_timeout(800)
        print(g.evaluate('location.hash'),g.inner_text('#lhd').replace('\n',' | ')); g.fill('#lq','Ich habe schon eine Hose'); g.press('#lq','Enter'); g.wait_for_timeout(700); print(g.inner_text('#lhd').replace('\n',' | '),'##',g.inner_text('#say').replace('\n',' | '))
        g.locator('.ck',has_text='Regenjacke').locator('[data-su]').click(); g.wait_for_timeout(2300); print(g.inner_text('#lt').replace('\n',' | ')[:200]); g.locator('[data-mk]').first.click(); g.locator('#lt [data-gl]').click(); g.wait_for_timeout(900)
        g.screenshot(path=str(BILDER/f'n2_{w}.png'),full_page=True); print(g.inner_text('#lhd').replace('\n',' | ')); print('store',g.evaluate('Object.keys(STORE).length')); g.locator('[data-no]').first.click(); print(g.inner_text('#lft').replace('\n',' | ')[:160]); g.click('#undo')
        g.fill('#lq','kaputt'); g.press('#lq','Enter'); g.wait_for_timeout(500); print('err',g.inner_text('#th2')); g.click('#nW'); g.reload(); g.wait_for_timeout(500); 
        g.click('#home'); g.click('[data-bd]'); g.fill('#bq','bos'); g.click('#dbosch'); g.fill('#bq','Hornbach Eigenmarke'); print('Dialog',g.inner_text('#bg').replace('\n',' | '),g.inner_text('#bo')); g.fill('#bq',''); g.wait_for_timeout(100); g.screenshot(path=str(BILDER/f'n4_{w}.png')); g.click('#bo'); g.wait_for_timeout(700); print('Auswahl',g.inner_text('#aw').replace('\n',' | '),g.inner_text('#tks')); g.screenshot(path=str(BILDER/f'n5_{w}.png')); g.locator('[data-aw]').first.click(); g.wait_for_timeout(2300); print('Marke im Auftrag',g.evaluate("LOG.filter(x=>x.includes('Nur Produkte dieser Marken: Bosch')).length")); assert 'Nur Bosch' in g.inner_text('#lt')
        print(g.inner_text('#nL'),er,g.evaluate('document.documentElement.scrollWidth'))

        assert not er, er
        assert g.evaluate('document.documentElement.scrollWidth')<=w
print('Alles in Ordnung. Bilder:',BILDER)
