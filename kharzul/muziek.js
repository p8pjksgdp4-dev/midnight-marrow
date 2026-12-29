/* muziek.js: eigen beats kiezen en maken. De maker zelf staat in muziek/index.html */
(()=>{'use strict';
const MAKER=document.currentScript.dataset.maker||'muziek/index.html',KEY='kharzul-muziek',VOL='kharzul-muziekvolume';
const load=(k,d)=>{try{return localStorage.getItem(k)??d}catch(_){return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
const db=(mode,f)=>new Promise((ok,no)=>{const o=indexedDB.open('midnight-beats',1);o.onupgradeneeded=()=>o.result.createObjectStore('b');o.onerror=()=>no(o.error);o.onsuccess=()=>{const t=o.result.transaction('b',mode),q=f(t.objectStore('b'));t.oncomplete=()=>{o.result.close();ok(q.result)};t.onerror=t.onabort=()=>{o.result.close();no(t.error)}}});
const el=(t,x,p,f)=>{const e=document.createElement(t);if(x)e.textContent=x;if(f)e.onclick=f;p?.append(e);return e};
const beats=new Map();let sel=load(KEY,''),vol=Math.min(10,Math.max(0,+load(VOL,5)||0)),started=false,frame=null,cur=null,busy='',note='';
const css=el('style');css.textContent=`
#muz,#muzmk{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;background:rgba(6,9,4,.96);color:#e8efd0;font:bold 15px ui-monospace,Menlo,monospace;padding:calc(12px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left))}
#muzmk{background:#091c1e;padding-top:env(safe-area-inset-top);padding-bottom:0;z-index:61}
#muzmk iframe{flex:1;min-height:0;width:100%;border:0}
#muz button,#muzmk>button{font:inherit;min-height:44px;background:#1c2510;color:#e8efd0;border:2px solid #8a9a4e;border-radius:8px;padding:8px 14px;touch-action:manipulation}
#muzmk>button{flex:none;margin:6px 0}
#muzh{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}#muzh b{margin-right:auto;font-size:18px;color:#ffd23a}
#muzl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px;overflow-y:auto;touch-action:pan-y;align-content:start}
#muzl button{text-align:left;min-height:58px;overflow-wrap:anywhere;touch-action:pan-y}#muzl small{display:block;font-weight:400;font-size:12px;color:#c3cda8}
#muzl .on{background:#7a0f26;border-color:#e8be3c}#muzl .mk{background:#b7c96b;color:#141a08;border-color:#b7c96b}#muzl .mk small{color:#141a08}`;
document.head.append(css);
const wake=()=>{try{if(!ac)initAudio(new (window.AudioContext||window.webkitAudioContext)());ac.resume().catch(()=>{})}catch(_){}};
const panel=el('div','',document.body);panel.id='muz';const head=el('div','',panel);head.id='muzh';el('b','MUSIC',head);
const step=d=>()=>{vol=Math.min(10,Math.max(0,vol+d));save(VOL,vol);draw();tick()};
const minus=el('button','-',head,step(-1)),vl=el('span','',head),plus=el('button','+',head,step(1));minus.setAttribute('aria-label','Softer');plus.setAttribute('aria-label','Louder');
el('button','BACK',head,()=>{panel.style.display='none'});const list=el('div','',panel);list.id='muzl';
const box=el('div','',document.body);box.id='muzmk';el('button','BACK TO THE GAME',box,shut);
function shut(){frame?.remove();frame=null;box.style.display='none';draw();tick()}
function make(){wake();frame=document.createElement('iframe');frame.name='mmgame';frame.title='Music maker';frame.allow='autoplay; microphone';frame.src=MAKER;box.append(frame);box.style.display='flex';tick()}
function pick(n){sel=n;save(KEY,n);started=true;note='';wake();draw();tick()}
function row(t,s,on,f){const b=el('button',t,list,f);el('small',s,b);if(on)b.className='on';return b}
function draw(){list.replaceChildren();vl.textContent='VOLUME '+vol*10+'%';
 row('NO MUSIC','Only the crypt...',!beats.has(sel),()=>pick(''));
 for(const n of [...beats.keys()].reverse()){row(n,note&&n===sel?note:'Your own beat',n===sel,()=>pick(n));
  if(n===sel){const x=row('REMOVE THIS BEAT','',false,()=>{if(!x.dataset.s){x.dataset.s=1;x.textContent='SURE? TAP AGAIN';return}beats.delete(n);db('readwrite',s=>s.delete(n)).catch(()=>{});pick('')})}}
 row('+ MAKE YOUR OWN BEAT','Techno, dungeon, boss and more',false,make).className='mk';
 if(!soundOn&&sel)row('SOUND IS OFF','Turn it on in your BAG to hear music',false,()=>{})}
/* spelen: een lus, zachter in menu's en filmpjes, stil als het geluid uit staat */
function stop(){if(!cur)return;const c=cur;cur=null;c.g.gain.setTargetAtTime(0,ac.currentTime,.1);c.s.stop(ac.currentTime+.6)}
function tick(){
 if(state==='play')started=true;const want=started&&!frame&&ac&&beats.has(sel)?sel:'';
 if(cur&&(cur.n!==want||cur.w!==beats.get(want)))stop();
 if(want&&!cur&&busy!==want){const w=beats.get(want);busy=want;
  ac.decodeAudioData(w.slice(0),b=>{busy='';if(cur||frame||sel!==want||beats.get(want)!==w)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(ac.destination);s.start();cur={n:want,w,s,g};tick()},()=>{busy='';beats.delete(want);draw()})}
 if(cur){const quiet=state==='cut'?.35:state==='play'||panel.style.display==='flex'?1:.55;cur.g.gain.setTargetAtTime(soundOn&&!document.hidden?vol/10*.6*quiet:0,ac.currentTime,.12)}}
setInterval(tick,300);document.addEventListener('visibilitychange',tick);
addEventListener('message',e=>{const m=e.data;if(!frame||e.source!==frame.contentWindow||!m||m.mm!=='beat'||!(m.wav instanceof ArrayBuffer))return;
 const n=String(m.name||'My beat').slice(0,40);beats.delete(n);beats.set(n,m.wav);db('readwrite',s=>s.put(m.wav,n)).catch(()=>{note='Only until you close the game';draw()});shut();pick(n);list.scrollTop=0});
Promise.all([db('readonly',s=>s.getAllKeys()),db('readonly',s=>s.getAll())]).then(([k,v])=>{const now=new Map(beats);beats.clear();k.forEach((n,i)=>beats.set(n,v[i]));for(const [n,w] of now){beats.delete(n);beats.set(n,w)}draw()},()=>{});
const btn=el('button','\u266B MUSIC',null,()=>{wake();draw();panel.style.display='flex';tick()});btn.id='muzbtn';
const near=document.getElementById('settings');if(near){near.after(btn);btn.style.cssText=near.style.cssText;css.textContent+='#muzbtn{font:13px ui-monospace,Menlo,monospace;background:#1c2510;color:#e8efd0;border:2px solid #8a9a4e;border-radius:8px;padding:10px 14px;margin-top:12px}'}else $('card').append(btn);
draw();
})();
