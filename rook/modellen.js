// Vape, sigaret, sigaar, aansteker, skelethand, asbak, vuur en rook. Alles is hier getekend met code (three.js), er zijn geen losse bestanden.
// Maat: 1 = 1 centimeter. Sigaret en sigaar liggen langs de x-as: x=0 is de kant van je mond. De vape staat rechtop.
{
const V=(x,y,z)=>new THREE.Vector3(x,y,z),rn=(a=1,b=0)=>b+Math.random()*(a-b);
const NOISE=`
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1)*.28+n3(p*4.3)*.17;}`;
function tex(w,h,draw,rx=1,ry=1,col=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);if(col)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function grain(g,w,h,[r,gg,b],k){const d=g.createImageData(w,h);for(let i=0;i<w*h;i++){const q=(Math.random()-.5)*k;d.data.set([r+q,gg+q,b+q,255],i*4)}g.putImageData(d,0,0)}
const std=o=>new THREE.MeshStandardMaterial(o);
const mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);if(p)o.position.set(...p);o.castShadow=o.receiveShadow=true;return o};
const lathe=(pts,m,n=48)=>mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n),m);
function rbox(w,h,d,r,b=.08){ // doos met ronde hoeken, onderkant op y=0
 const s=new THREE.Shape(),x=w/2-b,y=d/2-b;r=Math.min(r,x,y);s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);
 const g=new THREE.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:12});g.rotateX(-Math.PI/2);g.translate(0,b,0);return g}
// de goblin van ons eigen merk GOBBO, net als op het pakje in het spel
function gob(g,x,y,s){const P=(q,c)=>{g.fillStyle=c;g.beginPath();q.forEach(([a,b],i)=>i?g.lineTo(x+a*s,y+b*s):g.moveTo(x+a*s,y+b*s));g.fill()};P([[-5,-3],[-15,-9],[-6,2]],'#3f8f3c');P([[5,-3],[15,-9],[6,2]],'#3f8f3c');P([[-6,-6],[6,-6],[7,1],[0,9],[-7,1]],'#57ad4c');P([[-5,-2],[-1,0],[-4,1]],'#101a10');P([[5,-2],[1,0],[4,1]],'#101a10');P([[-1,0],[1,0],[2,4],[-1,4]],'#3f8f3c');P([[-3,6],[4,5],[4,6],[-3,7]],'#101a10')}

// ---- iets dat brandt. x van a tot L. uF = waar het vuur zit, uE = waar de as ophoudt
function burner({L,R,a,map,bump,paper,ash,seg=200}){
 const u={uF:{value:L+1},uE:{value:L+1},uG:{value:0},uT:{value:0},uR:{value:R},uL:{value:0},uAsh:{value:new THREE.Color(ash)}};
 const g=new THREE.CylinderGeometry(R,R,L-a,40,seg,true);g.rotateZ(-Math.PI/2);g.translate((L+a)/2,0,0);
 const m=std({map,bumpMap:bump,bumpScale:paper?.006:.03,roughness:paper?.92:.62,side:THREE.DoubleSide});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uF,uE,uR,uL;varying vec3 vB;'+NOISE)
  .replace('#include <begin_vertex>',`vec3 transformed=position;vB=position;
   if(uL>.5){float e=min(position.x,uE);float k=smoothstep(uF-.05*uR,uF+.5*uR,e);
   float t=sqrt(clamp((uE-e)/(uR*.8),0.,1.));
   float lump=n3(vec3(e*3./uR*.5,position.yz*2.2/uR));
   transformed.yz*=(1.-k*(.05+.17*lump))*mix(1.,t,k);transformed.x=e;transformed.y-=k*pow(max(e-uF,0.),2.)*.03/uR*.4;vB=vec3(e,position.yz);}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uF,uG,uT,uR,uL;uniform vec3 uAsh;varying vec3 vB;'+NOISE)
  .replace('#include <map_fragment>',`#include <map_fragment>
   float bf=-9.,crk=0.,hot=0.;
   if(uL>.5){vec3 q=vB/uR;float nn=fb(q*vec3(2.2,1.6,1.6));bf=(vB.x-uF)/uR+(nn-.5)*.55;crk=fb(q*vec3(5.,4.,4.));
    vec3 c=diffuseColor.rgb;c=mix(c,vec3(.30,.15,.05),smoothstep(-1.1,-.25,bf)*.85);c=mix(c,vec3(.012,.01,.009),smoothstep(-.42,-.08,bf));
    vec3 as=uAsh*(.35+1.05*crk)*mix(.7,1.,smoothstep(.2,1.6,bf));as*=mix(1.,.45,smoothstep(.60,.72,n3(q*vec3(7.,3.,3.)+4.)));
    c=mix(c,as,smoothstep(.12,.5,bf));diffuseColor.rgb=c;
    float w=.17+.42*uG;hot=exp(-pow((bf-.1)/w,2.))*(.35+1.5*smoothstep(.3,.75,fb(q*vec3(6.,4.,4.)+vec3(uT*.35,0.,uT*.2))));
    hot+=smoothstep(.5,.66,crk)*exp(-max(bf,0.)*(1.9-uG))*step(0.,bf)*(.25+uG)*.9;}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,smoothstep(-.6,0.,bf));')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=mix(vec3(.9,.09,.01),vec3(1.,.42,.08),clamp(hot*(.35+uG*.6),0.,1.))*hot*(.7+5.5*uG);`)};
 const o=mesh(g,m);o.frustumCulled=false;
 const c=mesh(new THREE.CircleGeometry(R*.985,32),std({map:tex(96,96,(g,w,h)=>{g.fillStyle='#3a2210';g.fillRect(0,0,w,h);for(let i=0;i<420;i++){g.strokeStyle=['#7a4a20','#a06a30','#24140a','#5c3616','#8a5c2a'][i%5];g.lineWidth=rn(3,1);const x=rn(w),y=rn(h),t=rn(7);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(t)*rn(11,3),y+Math.sin(t)*rn(11,3));g.stroke()}}),roughness:1}));c.rotation.y=Math.PI/2;c.position.x=L-.02;
 const light=new THREE.PointLight('#ff6a1c',0,14,1.6),grp=new THREE.Group();grp.add(o,c,light);
 // stukjes as die eraf vallen
 const ashM=std({color:ash,roughness:1,map:tex(64,64,(g,w,h)=>{grain(g,w,h,[185,182,178],80);for(let i=0;i<40;i++){g.fillStyle='#555';g.fillRect(rn(w),rn(h),rn(9,2),2)}})});
 return{L,R,u,g:grp,light,ashM,
  reset(){u.uF.value=u.uE.value=L;u.uL.value=0;u.uG.value=0;c.visible=true},
  light_(){u.uL.value=1;u.uE.value=L;u.uF.value=L-R*.7;c.visible=false},
  get lit(){return u.uL.value>0},get tip(){return u.uL.value?u.uF.value:L},
  chunk(){const len=Math.max(.15,u.uE.value-u.uF.value-R*.3),g=new THREE.CylinderGeometry(R*.82,R*.86,len,14,6);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+(Math.sin(p.getX(i)*31+p.getY(i)*17)*Math.cos(p.getZ(i)*23))*.14;p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k)}g.computeVertexNormals();g.rotateZ(Math.PI/2);const m=mesh(g,ashM);m.userData={len};const at=(u.uF.value+u.uE.value)/2;u.uE.value=u.uF.value+R*.35;return[m,at]},
  tick(t){u.uT.value=t;light.position.set(this.tip+.2,R*1.6,0);light.intensity=this.lit?(.25+u.uG.value*2)*(1+.12*Math.sin(t*23)+.1*Math.sin(t*37)):0}}}

function sigaret(){
 const L=8.4,R=.4,F=2.5;
 const paper=tex(256,128,(g,w,h)=>{grain(g,w,h,[243,240,232],7);g.fillStyle='rgba(150,140,120,.13)';for(let x=0;x<w;x+=5)g.fillRect(0,x*h/w,w,1);g.fillStyle='rgba(120,110,90,.25)';g.fillRect(0,20,w,1.5)});paper.repeat.set(2,1);
 const b=burner({L,R,a:F,map:paper,bump:paper,paper:true,ash:'#b9b7b4'});
 const cork=tex(256,256,(g,w,h)=>{grain(g,w,h,[205,140,66],16);for(let i=0;i<420;i++){g.fillStyle=['rgba(240,200,130,.75)','rgba(150,88,34,.6)','rgba(228,176,100,.7)'][i%3];g.beginPath();g.ellipse(rn(w),rn(h),rn(6,1),rn(3,1),rn(3),0,7);g.fill()}});
 const f=mesh(new THREE.CylinderGeometry(R*1.015,R*1.015,F,40,1,true),std({map:cork,roughness:.7}));f.rotation.z=-Math.PI/2;f.position.x=F/2;
 const gold=std({color:'#d9a93a',metalness:1,roughness:.3});for(const x of[F-.06,F-.2]){const r=mesh(new THREE.CylinderGeometry(R*1.022,R*1.022,x>F-.1?.07:.03,40,1,true),gold);r.rotation.z=-Math.PI/2;r.position.x=x;b.g.add(r)}
 const e=mesh(new THREE.CircleGeometry(R,32),std({map:tex(64,64,(g,w,h)=>grain(g,w,h,[238,230,208],36)),roughness:1}));e.rotation.y=-Math.PI/2;
 const nm=mesh(new THREE.CylinderGeometry(R*1.012,R*1.012,1.5,40,1,true),std({transparent:true,roughness:.9,map:tex(512,256,(g,w,h)=>{g.fillStyle='#2d5c36';g.font='bold 62px Georgia,serif';g.textAlign='center';for(const x of[.25,.75]){g.save();g.translate(w*x,h/2);g.rotate(-Math.PI/2);g.fillText('GOBBO',0,20);g.restore()}})}));nm.rotation.z=-Math.PI/2;nm.position.x=F+.9;nm.castShadow=false;
 b.g.add(f,e,nm);b.name=nm;return b}

function sigaar(){
 const L=13,R=.95;
 const draw=(bumpy)=>(g,w,h)=>{if(bumpy){g.fillStyle='#808080';g.fillRect(0,0,w,h)}else grain(g,w,h,[104,60,30],14);
  for(let i=0;i<900;i++){g.strokeStyle=bumpy?(i%2?'rgba(255,255,255,.10)':'rgba(0,0,0,.12)'):['rgba(48,24,10,.22)','rgba(150,92,48,.16)','rgba(70,36,16,.22)'][i%3];g.lineWidth=rn(2.4,.5);const x=rn(w),y=rn(h),l=rn(120,20);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y+l*.12+rn(4,-4),x+l,y+l*.3);g.stroke()}
  for(let i=0;i<34;i++){g.strokeStyle=bumpy?'rgba(255,255,255,.6)':'rgba(58,30,12,.6)';g.lineWidth=rn(3,1);const x=rn(w,-80),y=rn(h),l=rn(190,60);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y+l*.1,x+l,y+l*.42);g.stroke()}
  for(let i=-3;i<9;i++){const x=i*w/5;g.strokeStyle=bumpy?'rgba(0,0,0,.9)':'rgba(30,14,5,.75)';g.lineWidth=3;g.beginPath();g.moveTo(x,0);g.lineTo(x+w*.4,h);g.stroke();g.strokeStyle=bumpy?'rgba(255,255,255,.6)':'rgba(160,100,55,.35)';g.beginPath();g.moveTo(x+4,0);g.lineTo(x+4+w*.4,h);g.stroke()}};
 const rot=t=>{t.center.set(.5,.5);t.rotation=Math.PI/2;return t},map=rot(tex(1024,512,draw(false))),bump=rot(tex(1024,512,draw(true),1,1,false));
 const b=burner({L,R,a:1.6,map,bump,paper:false,ash:'#d4d2ce'});
 const leaf=std({map,bumpMap:bump,bumpScale:.03,roughness:.62});
 const cap=lathe([[.001,0],[.42,0],[.50,.03],[.62,.12],[.78,.36],[.88,.7],[.94,1.15],[R,1.6]],leaf);cap.rotation.z=-Math.PI/2;
 const cut=mesh(new THREE.CircleGeometry(.44,24),std({color:'#4a2a12',roughness:1}));cut.rotation.y=-Math.PI/2;cut.position.x=-.01;
 const bt=tex(1024,192,(g,w,h)=>{g.fillStyle='#1c4a28';g.fillRect(0,0,w,h);for(const y of[0,h-26]){g.fillStyle='#d9a93a';g.fillRect(0,y,w,26);g.fillStyle='#7a5312';for(let x=0;x<w;x+=16){g.beginPath();g.arc(x+8,y+13,4,0,7);g.fill()}}for(const x of[128,384,640,896]){g.fillStyle='#d9a93a';g.beginPath();g.ellipse(x,h/2,86,72,0,0,7);g.fill();g.fillStyle='#efe8d6';g.beginPath();g.ellipse(x,h/2,76,62,0,0,7);g.fill();g.save();g.translate(x,h/2);g.rotate(Math.PI/2);gob(g,0,0,4);g.restore()}});
 const band=mesh(new THREE.CylinderGeometry(R*1.025,R*1.025,1.7,64,1,true),std({map:bt,roughness:.38,metalness:.35}));band.rotation.z=-Math.PI/2;band.position.x=3.6;
 b.g.add(cap,cut,band);return b}

function vape(){
 const g=new THREE.Group(),W=4.4,H=8.2,D=2.7;
 const steel=std({color:'#c9ccd2',metalness:1,roughness:.22}),brass=std({color:'#dba53a',metalness:1,roughness:.26}),dark=std({color:'#15181a',metalness:.5,roughness:.45});
 const paint=std({color:'#1f5a34',metalness:.75,roughness:.34,bumpMap:tex(128,128,(g,w,h)=>grain(g,w,h,[128,128,128],60),1,1,false),bumpScale:.003});
 g.add(mesh(rbox(W,H,D,.8,.14),paint));
 const plate=mesh(new THREE.BoxGeometry(2.9,6.9,.1),dark,[0,H/2,D/2]);g.add(plate);
 // schermpje
 const c=document.createElement('canvas');c.width=256;c.height=320;const x=c.getContext('2d'),st=new THREE.CanvasTexture(c);st.colorSpace=THREE.SRGBColorSpace;
 g.add(mesh(new THREE.PlaneGeometry(2.4,3),new THREE.MeshBasicMaterial({map:st,toneMapped:false}),[0,5.75,D/2+.06]));
 const scr=(on,t,puffs,bat)=>{x.fillStyle='#050a07';x.fillRect(0,0,256,320);x.strokeStyle='#d8f3df';x.lineWidth=5;x.strokeRect(168,18,62,28);x.fillStyle=bat>.25?'#7dff9a':'#ff5a3c';x.fillRect(173,23,52*bat,18);x.fillRect(231,26,6,12);x.fillStyle='#d8f3df';x.font='bold 26px sans-serif';x.textAlign='left';x.fillText(Math.round(bat*100)+'%',24,42);
  x.fillStyle=on?'#ffc23c':'#fff';x.font='bold 104px sans-serif';x.textAlign='center';x.fillText('80',108,166);x.font='bold 44px sans-serif';x.fillText('W',204,166);
  x.fillStyle='#233b2b';x.fillRect(24,190,208,16);x.fillStyle='#ffc23c';x.fillRect(24,190,208*Math.min(1,t/2.4),16);x.fillStyle='#d8f3df';x.font='28px sans-serif';x.textAlign='left';x.fillText(on?t.toFixed(1)+' sec':'klaar',24,250);x.fillText('trekjes '+puffs,24,290);st.needsUpdate=true};scr(false,0,0,.92);
 g.add(mesh(new THREE.PlaneGeometry(2.1,2.1),std({roughness:.4,metalness:.4,map:tex(256,256,(g,w,h)=>{g.fillStyle='#15181a';g.fillRect(0,0,w,h);g.fillStyle='#d9a93a';g.beginPath();g.arc(128,108,92,0,7);g.fill();g.fillStyle='#efe8d6';g.beginPath();g.arc(128,108,82,0,7);g.fill();gob(g,128,106,4.6);g.fillStyle='#d9a93a';g.font='bold 40px Georgia,serif';g.textAlign='center';g.fillText('GOBBO',128,246)})}),[0,2.6,D/2+.06]));
 // knoppen aan de rechterkant
 const btn=new THREE.Group();const b=mesh(new THREE.CylinderGeometry(.52,.56,.3,32),steel);b.rotation.z=-Math.PI/2;btn.add(b);const ring=mesh(new THREE.TorusGeometry(.62,.07,10,40),new THREE.MeshStandardMaterial({color:'#222',emissive:'#ff7a1c',emissiveIntensity:.2}));ring.rotation.y=Math.PI/2;ring.position.x=.02;g.add(ring);btn.position.set(W/2+.08,6.3,.1);ring.position.set(W/2+.02,6.3,.1);g.add(btn);
 for(const y of[4.7,3.9]){const q=mesh(new THREE.CylinderGeometry(.24,.26,.16,24),steel,[W/2+.05,y,.1]);q.rotation.z=-Math.PI/2;g.add(q)}
 // tank
 const T=new THREE.Group();T.position.y=H;g.add(T);
 T.add(lathe([[0,0],[1.2,0],[1.24,.05],[1.24,.3],[1.1,.34],[1.1,.44],[1.2,.48],[1.2,.8],[1.14,.86],[.3,.86]],steel));
 T.add(lathe([[.3,3],[1.14,3],[1.2,3.06],[1.2,3.34],[1.1,3.4],[1.1,3.48],[1.17,3.52],[1.17,3.8],[.9,3.96],[.5,4]],steel));
 T.add(lathe([[1.245,.12],[1.265,.17],[1.245,.22]],brass),lathe([[1.205,3.15],[1.225,3.2],[1.205,3.25]],brass));
 const kn=std({color:'#9fa3aa',metalness:1,roughness:.35});for(let i=0;i<30;i++){const a=i/30*6.283,q=mesh(new THREE.BoxGeometry(.05,.24,.09),kn,[Math.cos(a)*1.18,3.66,Math.sin(a)*1.18]);q.rotation.y=-a;T.add(q)}
 const glass=mesh(new THREE.CylinderGeometry(1.17,1.17,2.14,48,1,true),new THREE.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.17,roughness:.04,metalness:0,clearcoat:1,envMapIntensity:2.4,side:THREE.DoubleSide,depthWrite:false}),[0,1.93,0]);glass.castShadow=false;glass.renderOrder=3;
 const liq=mesh(new THREE.CylinderGeometry(1.1,1.1,1.35,48),new THREE.MeshPhysicalMaterial({color:'#e58a1a',transparent:true,opacity:.55,roughness:.08,envMapIntensity:1.3,depthWrite:false,emissive:'#7a3200',emissiveIntensity:.35}),[0,1.55,0]);liq.castShadow=false;liq.renderOrder=2;
 T.add(glass,liq,lathe([[.42,.8],[.42,1],[.5,1.04],[.5,2.3],[.36,2.45],[.36,3]],steel,32));
 // gaatjes met gloeiende draad (coil)
 const hot=std({color:'#50443a',metalness:.8,roughness:.4,emissive:'#ff5a10',emissiveIntensity:0});for(let i=0;i<4;i++){const a=i*Math.PI/2+.75,w=new THREE.Group();const h=mesh(new THREE.CircleGeometry(.24,20),std({color:'#120c08'}));h.position.z=.507;w.add(h);class K extends THREE.Curve{getPoint(t){const q=t*6.283*5;return V((t-.5)*.4,Math.cos(q)*.1,.53+Math.sin(q)*.03)}}w.add(mesh(new THREE.TubeGeometry(new K(),90,.018,6),hot));w.rotation.y=a;w.position.y=1.5;T.add(w)}
 const bub=[];const bm=new THREE.MeshPhysicalMaterial({color:'#ffe2b0',transparent:true,opacity:.75,roughness:.05,envMapIntensity:2});for(let i=0;i<22;i++){const q=mesh(new THREE.SphereGeometry(1,10,8),bm);q.castShadow=false;q.renderOrder=2;q.userData={a:rn(6.28),r:rn(1,.62),t:rn(1),s:rn(.09,.03)};q.scale.setScalar(.001);T.add(q);bub.push(q)}
 T.add(lathe([[.3,3.96],[.62,4],[.62,4.12],[.5,4.2],[.44,4.6],[.47,5],[.6,5.3],[.6,5.42],[.5,5.5],[.36,5.5],[.3,5.4],[.26,4.4]],std({color:'#1a1410',roughness:.25,metalness:.1,map:tex(128,128,(g,w,h)=>{grain(g,w,h,[214,170,80],10);for(let i=0;i<60;i++){g.fillStyle=['#2a1a10','#5a3512','#f0c870'][i%3];g.beginPath();g.ellipse(rn(w),rn(h),rn(16,3),rn(9,2),rn(3),0,7);g.fill()}}),color:'#fff'})));
 const li=new THREE.PointLight('#ff7a20',0,16,1.6);li.position.set(0,1.6,1.9);T.add(li);
 let last=0;return{g,H:H+5.5,btn,scr,tick(t,dt,on,press){btn.position.x=W/2+.08-press*.13;ring.material.emissiveIntensity+=((on?4:.35)-ring.material.emissiveIntensity)*Math.min(1,dt*12);hot.emissiveIntensity+=((on?5:0)-hot.emissiveIntensity)*Math.min(1,dt*(on?5:3));li.intensity=hot.emissiveIntensity*.75*(1+.05*Math.sin(t*50));
   for(const q of bub){const d=q.userData,go=hot.emissiveIntensity>.6||d.t<.98&&d.on;d.on=go;if(!go){q.scale.setScalar(.001);continue}d.t+=dt*(1.1+d.s*6);if(d.t>1){d.t=0;d.a=rn(6.28)}q.position.set(Math.cos(d.a)*d.r,1+d.t*1.18,Math.sin(d.a)*d.r);q.position.x+=Math.sin(t*9+d.a*5)*.03;q.scale.setScalar(d.s*(.6+d.t*.7))}}}}

function aansteker(){
 const g=new THREE.Group(),m=std({color:'#c4c7ce',metalness:1,roughness:.24}),d=std({color:'#8d9098',metalness:1,roughness:.4}),W=3.7,D=1.25;
 g.add(mesh(rbox(W,3.6,D,.25),m));
 const sk=mesh(new THREE.PlaneGeometry(2.3,2.3),std({transparent:true,metalness:.9,roughness:.5,map:tex(256,256,(g)=>{g.fillStyle='#2a2b30';g.beginPath();g.arc(128,108,82,0,7);g.fill();g.fillRect(82,160,92,62);g.fillStyle='#d9dbe0';for(const x of[94,162]){g.beginPath();g.ellipse(x,112,23,27,0,0,7);g.fill()}g.beginPath();g.moveTo(128,136);g.lineTo(116,162);g.lineTo(140,162);g.fill();for(let i=0;i<5;i++)g.fillRect(92+i*17,190,5,32)})}),[0,1.85,D/2+.012]);sk.castShadow=false;g.add(sk);
 const ch=mesh(rbox(1.7,1.35,.95,.3),d,[-.1,3.55,0]);g.add(ch);for(let i=0;i<4;i++)for(let j=0;j<3;j++){const h=mesh(new THREE.CircleGeometry(.1,14),std({color:'#0c0c0e'}),[-.62+i*.35,3.85+j*.33,.48]);g.add(h)}
 const wh=mesh(new THREE.CylinderGeometry(.36,.36,.42,26),std({color:'#777a80',metalness:1,roughness:.55,flatShading:true}),[1.02,4.45,0]);wh.rotation.x=Math.PI/2;g.add(wh);
 g.add(mesh(new THREE.CylinderGeometry(.1,.1,.5,10),std({color:'#1b1714',roughness:1}),[-.1,4.95,0]));
 const lid=new THREE.Group();lid.position.set(-W/2,3.62,0);const l=mesh(rbox(W,2,D,.25),m);l.position.x=W/2;lid.add(l);g.add(lid);
 const fl=vuur(.95,2.7);fl.position.set(-.1,5.05,0);g.add(fl);const li=new THREE.PointLight('#ffa040',0,40,1.5);li.position.set(-.1,6.4,.4);g.add(li);
 return{g,fl,top:V(-.1,6.6,0),set(open,fire,t){lid.rotation.z=open*2.15;wh.rotation.y=fire*3;fl.visible=fire>.02;fl.scale.set(1,Math.max(.01,fire),1);fl.material.uniforms.t.value=t;li.intensity=fire*2.6*(1+.12*Math.sin(t*21)+.09*Math.sin(t*33))}}}

function vuur(w,h){const g=new THREE.PlaneGeometry(w*2.4,h*1.15,1,1);g.translate(0,h*.5,0);
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{t:{value:0},s:{value:rn(50)}},
 vertexShader:`varying vec2 v;void main(){v=uv;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec4 o=modelMatrix*vec4(0.,position.y,0.,1.);vec3 c=(modelMatrix*vec4(position.x,0.,0.,0.)).xyz;o.xyz+=r*sign(position.x)*length(c);gl_Position=projectionMatrix*viewMatrix*o;}`,
 fragmentShader:`varying vec2 v;uniform float t,s;${NOISE}void main(){float y=v.y*1.08-.04;float x=(v.x-.5)*2.4;x+=(n3(vec3(y*2.4-t*2.6,s,t*.6))-.5)*y*1.1;
 float w=.62*pow(clamp(y+.02,0.,1.),.42)*pow(clamp(1.-y,0.,1.),.75)*1.35;w*=.9+.2*n3(vec3(y*4.-t*4.,s+9.,0.));float d=abs(x)/max(w,.001);float a=smoothstep(1.,.45,d);float core=smoothstep(.85,.1,d+y*.35);
 vec3 c=mix(vec3(1.,.24,.02),vec3(1.,.72,.26),core);c=mix(c,vec3(1.,.95,.75),core*core*.7);float base=smoothstep(.26,.0,y);c=mix(c,vec3(.12,.3,1.),base*.8);a*=mix(1.,.55,base)*smoothstep(0.,.03,y);gl_FragColor=vec4(c*a*1.35,a);}`});
 const o=new THREE.Mesh(g,m);o.renderOrder=6;o.frustumCulled=false;return o}

// ---- skelethand. Elke vinger is een rijtje gewrichten
const boneT=()=>boneT.m||(boneT.m=std({roughness:.72,map:tex(128,128,(g,w,h)=>{grain(g,w,h,[222,208,176],20);for(let i=0;i<70;i++){g.fillStyle=['rgba(120,88,48,.16)','rgba(255,250,230,.25)','rgba(80,56,30,.2)'][i%3];g.beginPath();g.ellipse(rn(w),rn(h),rn(9,1),rn(4,1),rn(3),0,7);g.fill()}}),bumpMap:tex(128,128,(g,w,h)=>{grain(g,w,h,[128,128,128],50);g.fillStyle='#444';for(let i=0;i<30;i++)g.fillRect(rn(w),rn(h),rn(5,1),1)},1,1,false),bumpScale:.02}));
function bone(a,b,r,end=1){const L=a.distanceTo(b),q=[[0,.0],[.75,.02],[1.12,.07],[1.16,.13],[.92,.2],[.68,.32],[.62,.5],[.66,.68],[.86*end,.8],[1.04*end,.88],[1.0*end,.94],[.66*end,.985],[0,1]].map(([x,y])=>[x*r,y*L]);
 const o=lathe(q,boneT(),18);o.position.copy(a);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o}
function hand({wrist,arm,fingers,thumb,mir=1,s=1}){const g=new THREE.Group(),p=a=>V(a[0]*mir,a[1],a[2]),w=p(wrist),ad=p(arm).normalize();
 const kn=fingers.map(f=>p(f[0])),mid=kn[1].clone().sub(w).normalize(),across=kn[0].clone().sub(kn[kn.length-1]).normalize();
 fingers.forEach((f,i)=>{const q=f.map(p),c=w.clone().addScaledVector(across,(1.5-i)*.55*s).addScaledVector(mid,.5*s);g.add(bone(c,q[0],.42*s));for(let j=0;j<3;j++)g.add(bone(q[j],q[j+1],(.42-j*.055)*s,j===2?.62:1))});
 {const q=thumb.map(p),c=w.clone().addScaledVector(across,1.1*s);g.add(bone(c,q[0],.46*s));for(let j=0;j<q.length-1;j++)g.add(bone(q[j],q[j+1],(.45-j*.05)*s,j===q.length-2?.65:1))}
 for(let i=0;i<8;i++){const o=mesh(new THREE.SphereGeometry(.5*s,12,9),boneT());o.position.copy(w).addScaledVector(across,((i%4)-1.5)*.58*s).addScaledVector(mid,(i<4?.1:-.5)*s);o.scale.set(1,.85,.9);g.add(o)}
 const e=w.clone().addScaledVector(ad,20);for(const k of[-.62,.62])g.add(bone(w.clone().addScaledVector(across,k*s).addScaledVector(ad,.6*s),e.clone().addScaledVector(across,k*1.3*s),.6*s));
 // gescheurde zwarte mouw
 const pts=[];for(let i=0;i<=10;i++)pts.push([1.75*s+i*.13*s+Math.sin(i*2.3)*.12,i*1.7]);const sg=new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),40),sp=sg.attributes.position;for(let i=0;i<sp.count;i++){const y=sp.getY(i),a=Math.atan2(sp.getZ(i),sp.getX(i)),k=1+.09*Math.sin(a*5+y*.8)+.05*Math.sin(a*11-y);sp.setX(i,sp.getX(i)*k);sp.setZ(i,sp.getZ(i)*k);if(y<.1)sp.setY(i,-.7+.8*Math.sin(a*9)*Math.sin(a*4+1))}sg.computeVertexNormals();
 const sl=mesh(sg,std({color:'#241d2b',roughness:1,side:THREE.DoubleSide,bumpMap:tex(64,64,(g,w,h)=>{for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){g.fillStyle=(x+y)&4?'#aaa':'#444';g.fillRect(x,y,4,4)}},10,10,false),bumpScale:.03}));sl.position.copy(w).addScaledVector(ad,4.2*s);sl.quaternion.setFromUnitVectors(V(0,1,0),ad);g.add(sl);
 g.userData.arm=ad;return g}

function asbak(){const g=new THREE.Group(),m=std({roughness:.8,map:tex(256,256,(g,w,h)=>{grain(g,w,h,[104,100,98],34);for(let i=0;i<90;i++){g.fillStyle=['rgba(40,36,34,.3)','rgba(170,165,160,.18)'][i%2];g.beginPath();g.ellipse(rn(w),rn(h),rn(16,2),rn(8,1),rn(3),0,7);g.fill()}},3,1),bumpMap:tex(128,128,(g,w,h)=>grain(g,w,h,[128,128,128],120),4,2,false),bumpScale:.03});
 g.add(lathe([[0,0],[4.2,0],[4.7,.2],[5.1,.9],[5.2,1.5],[5,1.75],[4.6,1.7],[4.35,1.2],[4,.6],[3.4,.4],[0,.35]],m,64));
 const a=mesh(new THREE.CircleGeometry(3.6,40),std({roughness:1,map:tex(256,256,(g,w,h)=>{grain(g,w,h,[92,88,86],60);for(let i=0;i<500;i++){g.fillStyle=['#c9c6c2','#2a2726','#8a8682'][i%3];g.fillRect(rn(w),rn(h),rn(6,1),rn(4,1))}})}),[0,.44,0]);a.rotation.x=-Math.PI/2;g.add(a);return g}
function pakje(){const T=(w,h,f)=>std({roughness:.5,map:tex(w,h,(g)=>{g.fillStyle='#1f4d2b';g.fillRect(0,0,w,h);g.fillStyle='#d9a93a';g.fillRect(0,0,w,8);g.fillRect(0,h-16,w,10);f&&f(g)})}),s=T(64,256),t=T(128,64);
 const f=T(256,384,g=>{g.fillStyle='#d9a93a';g.beginPath();g.arc(128,150,92,0,7);g.fill();g.fillStyle='#efe8d6';g.beginPath();g.arc(128,150,84,0,7);g.fill();gob(g,128,148,5);g.fillStyle='#f4d679';g.font='bold 58px Georgia,serif';g.textAlign='center';g.fillText('GOBBO',128,318)});return mesh(new THREE.BoxGeometry(5.6,8.6,2.3),[s,s,t,t,f,f],[0,4.3,0])}
function flesje(){const g=new THREE.Group();g.add(lathe([[0,0],[1.4,0],[1.5,.1],[1.5,5],[1.3,5.5],[.7,5.8],[.7,6.1],[0,6.1]],new THREE.MeshPhysicalMaterial({color:'#e58a1a',transparent:true,opacity:.82,roughness:.12,clearcoat:1})));g.add(lathe([[.85,6],[.85,7.1],[.75,7.2],[.35,7.3],[.2,8.6],[0,8.65]],std({color:'#141414',roughness:.4})));
 const l=mesh(new THREE.CylinderGeometry(1.52,1.52,3.4,48,1,true),std({roughness:.6,map:tex(512,192,(g,w,h)=>{g.fillStyle='#efe8d6';g.fillRect(0,0,w,h);for(const x of[128,384]){gob(g,x,66,4);g.fillStyle='#1f4d2b';g.font='bold 40px Georgia,serif';g.textAlign='center';g.fillText('GOBBO SAP',x,150)}})}),[0,2.6,0]);l.rotation.y=1.85;g.add(l);return g}

// ---- rook: heel veel zachte wolkjes die meedrijven met de lucht
function rook(N=900){const q=new THREE.PlaneGeometry(2,2),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.attributes.position=q.attributes.position;
 const A=(n,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a},P=A('p',4),C=A('c',4),R=A('r',2);
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:`attribute vec4 p,c;attribute vec2 r;varying vec2 v;varying vec4 k;varying float s;void main(){v=position.xy;k=c;s=r.y;float a=r.x,x=cos(a),y=sin(a);vec4 o=viewMatrix*vec4(p.xyz,1.);k.a*=smoothstep(.8,3.5,-o.z);o.xy+=mat2(x,y,-y,x)*position.xy*p.w;gl_Position=projectionMatrix*o;}`,
 fragmentShader:`varying vec2 v;varying vec4 k;varying float s;uniform float t;${NOISE}void main(){float d=length(v);if(d>1.)discard;float n=fb(vec3(v*1.7+s*7.,s*31.+t*.25));float a=pow(1.-d,1.4)*smoothstep(.18,.75,n+.28*(1.-d));gl_FragColor=vec4(k.rgb*(.72+.5*n),k.a*a);}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=8;let L=[];
 return{o,get n(){return L.length},clear(){L=[]},add(p,v,o){if(L.length<N)L.push({p:p.clone(),v:v.clone(),t:0,T:3,s:.15,g:.4,a:.4,c:[.8,.82,.86],d:1.2,up:1.2,w:1,rot:rn(6.28),rv:rn(.5,-.5),z:Math.random(),...o})},
 tick(dt,t){m.uniforms.t.value=t;L=L.filter(q=>(q.t+=dt)<q.T);L.forEach((q,i)=>{const f=Math.exp(-q.d*dt);q.v.multiplyScalar(f);q.v.y+=q.up*dt;const age=Math.min(1,q.t*.55),w=q.w*age,y=q.p.y,x=q.p.x,z=q.p.z;
   q.p.x+=(q.v.x+w*(Math.sin(y*.75-t*1.5+z*.3)*.75+Math.sin(y*1.7+t*1.1)*.4*age))*dt;q.p.y+=(q.v.y+w*.35*Math.sin(x*1.2+t))*dt;q.p.z+=(q.v.z+w*(Math.cos(y*.6-t*1.2+x*.4)*.6))*dt;q.rot+=q.rv*dt;
   const u=q.t/q.T;P.setXYZW(i,q.p.x,q.p.y,q.p.z,q.s+q.g*q.t);C.setXYZW(i,...q.c,q.a*Math.min(1,q.t*9)*(1-u)**1.35);R.setXY(i,q.rot,q.z)});g.instanceCount=L.length;for(const a of[P,C,R])a.needsUpdate=true}}}
window.ROOK={V,rn,tex,grain,std,mesh,lathe,sigaret,sigaar,vape,aansteker,vuur,hand,asbak,pakje,flesje,rook};
}
