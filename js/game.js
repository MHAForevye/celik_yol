/* Sarkaç: Kayıp Tapınak (Three.js) */
(()=>{'use strict';
const T=THREE,$=id=>document.getElementById(id),cv=$('c'),PI=Math.PI;
const R=new T.WebGLRenderer({canvas:cv,antialias:true});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.5,300);
scene.fog=new T.Fog(0xd99a78,30,105);
const hemi=new T.HemisphereLight(0xffe2c4,0x2c4a4e,.75);scene.add(hemi);
const sun=new T.DirectionalLight(0xffc27a,.95);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:70});sun.shadow.bias=-.002;scene.add(sun,sun.target);
const rt=R.capabilities.isWebGL2?new T.WebGLMultisampleRenderTarget(1,1):new T.WebGLRenderTarget(1,1);
const comp=new T.EffectComposer(R,rt);comp.addPass(new T.RenderPass(scene,cam));comp.addPass(new T.UnrealBloomPass(new T.Vector2(256,256),.55,.5,.9));
let hq=true,ema=.016,slow=0;
function resize(){R.setPixelRatio(Math.min(devicePixelRatio||1,1.7));R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();comp.setPixelRatio(R.getPixelRatio());comp.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);resize();
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0];

/* dokular: kodla çizilir */
function tex(w,h,fn,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.repeat.set(rx||1,ry||1);return t}
const speck=(x,w,h,n,cols,r)=>{for(let i=0;i<n;i++){x.fillStyle=pick(cols);x.beginPath();x.arc(rnd(0,w),rnd(0,h),rnd(.5,r),0,7);x.fill()}};
function bricks(base,rows,cols,moss){return(x,w,h)=>{
  x.fillStyle='#4a3a2a';x.fillRect(0,0,w,h);const bh=h/rows,bw=w/cols;
  for(let r=0;r<rows;r++)for(let i=-1;i<cols;i++){const X=i*bw+(r%2)*bw/2,l=rnd(-9,9);
    x.fillStyle=`hsl(${base[0]},${base[1]}%,${base[2]+l}%)`;x.fillRect(X+3,r*bh+3,bw-6,bh-6);
    x.fillStyle='#fff3';x.fillRect(X+3,r*bh+3,bw-6,4);x.fillStyle='#0004';x.fillRect(X+3,r*bh+bh-8,bw-6,5);
    if(Math.random()<.35){x.strokeStyle='#0005';x.lineWidth=2;x.beginPath();let a=X+rnd(10,bw-10),b=r*bh+4;x.moveTo(a,b);for(let k=0;k<4;k++)x.lineTo(a+=rnd(-14,14),b+=bh/5);x.stroke()}}
  speck(x,w,h,1400,['#0002','#fff2'],2.5);if(moss)speck(x,w,h,moss,['#4f7a2ecc','#6d9438aa','#3d6126cc'],6);
}}
const lam=(o)=>new T.MeshLambertMaterial(o),M={
  path:lam({map:tex(384,384,(x,w,h)=>{bricks([38,34,58],6,4,0)(x,w,h);for(const a of[0,w-34])for(let i=0;i<260;i++){x.fillStyle=pick(['#4f7a2ecc','#6d9438bb']);x.beginPath();x.arc(a+rnd(0,34),rnd(0,h),rnd(2,7),0,7);x.fill()}})}),
  wall:lam({map:tex(256,256,bricks([32,24,40],5,3,260))}),
  wood:lam({map:tex(128,128,(x,w,h)=>{x.fillStyle='#6e4524';x.fillRect(0,0,w,h);for(let i=0;i<90;i++){x.fillStyle=pick(['#4a2c15','#8a5a30','#5a381c']);x.fillRect(rnd(0,w),0,rnd(1,4),h)}})}),
  leaf:lam({color:0x3f7d3a,side:T.DoubleSide}),leaf2:lam({color:0x6a9c3c,side:T.DoubleSide}),rock:lam({color:0x6f6a5c,flatShading:true}),
  gold:new T.MeshPhongMaterial({color:0xffc634,emissive:0x7a4a00,shininess:90,specular:0xffffff}),
  skin:lam({color:0xc98a5c}),shirt:lam({color:0xe9dcc0}),pant:lam({color:0x4a5a43}),boot:lam({color:0x3a2616}),hair:lam({color:0x33200f}),scarf:lam({color:0xd8402c}),
  beast:lam({color:0x2b2a30,flatShading:true}),eye:new T.MeshBasicMaterial({color:0xffa22e}),flame:new T.MeshBasicMaterial({color:0xffb43a,transparent:true,opacity:.9}),
  mag:new T.MeshBasicMaterial({color:0x66e8ff}),shield:new T.MeshBasicMaterial({color:0x8dff7a,transparent:true,opacity:.35,depthWrite:false})
};
for(const k of['path','wall','wood']){const m=M[k].map;M[k]=new T.MeshPhongMaterial({map:m,bumpMap:m,bumpScale:.09,shininess:8,specular:0x221a10})}
const glowT=tex(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#fff7');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64)});
const glows={};
function glow(p,color,size,x,y,z,fog){const m=glows[color+''+fog]||(glows[color+''+fog]=new T.SpriteMaterial({map:glowT,color,fog:fog!==0,blending:T.AdditiveBlending,depthWrite:false,transparent:true})),o=new T.Sprite(m);o.scale.setScalar(size);o.position.set(x,y,z);p.add(o);return o}
const fallT=tex(64,256,(x,w,h)=>{x.fillStyle='#7fc4cc';x.fillRect(0,0,w,h);for(let i=0;i<140;i++){x.fillStyle=pick(['#fff9','#d8f4f4aa','#4d98a8aa']);x.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(12,50))}});
M.fall=new T.MeshBasicMaterial({map:fallT,transparent:true,opacity:.75});M.metal=new T.MeshPhongMaterial({color:0xaab6be,specular:0xffffff,shininess:120,emissive:0x1a2024});
const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,10),taper:new T.CylinderGeometry(.35,.55,1,8),ball:new T.SphereGeometry(.5,12,10),rock:new T.DodecahedronGeometry(.6,0),cone:new T.ConeGeometry(.5,1,7),leaf:new T.ConeGeometry(.35,2.6,4),coin:new T.CylinderGeometry(.34,.34,.09,16),ring:new T.TorusGeometry(.4,.13,8,20)};
G.coin.rotateX(PI/2);G.leaf.scale(1,1,.15);G.leaf.translate(0,1.3,0);
function mesh(p,geo,mat,x,y,z,sx,sy,sz,shadow){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx||1,sy||sx||1,sz||sx||1);if(shadow!==0)m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
const box=(p,mat,x,y,z,w,h,d,s)=>mesh(p,G.box,mat,x,y,z,w,h,d,s);

/* su, gökyüzü süsleri */
const waterT=tex(256,256,(x,w,h)=>{x.fillStyle='#1d5a63';x.fillRect(0,0,w,h);x.lineWidth=2;for(let i=0;i<150;i++){x.strokeStyle=pick(['#3d8a8a','#164650','#e8b48555']);const a=rnd(10,w-40),b=rnd(5,h-5);x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+12,b-5,a+rnd(18,30),b);x.stroke()}},40,40);
const water=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshPhongMaterial({map:waterT,bumpMap:waterT,bumpScale:.6,specular:0xb88a68,shininess:45}));water.rotation.x=-PI/2;water.position.y=-7;scene.add(water);
const far=new T.Group();scene.add(far);
const fm=[0,1].map(()=>new T.MeshBasicMaterial({fog:false}));
const halo=glow(far,0xff9a4a,95,-30,26,-170,0);glow(far,0xfff0c8,24,-30,26,-170,0);
for(let i=0;i<26;i++){const a=i/26*PI*2;mesh(far,G.cone,fm[i%2],Math.sin(a)*190,rnd(-6,0),Math.cos(a)*190,rnd(45,80),rnd(18,42),30,0)}
for(const[a,d,k]of[[.4,150,1],[2.3,165,1.3],[3.5,140,.8],[5.5,155,1.1]])for(let i=0;i<5;i++)mesh(far,G.box,fm[1],Math.sin(a)*d,(i*5-5)*k,Math.cos(a)*d,(32-i*6)*k,5*k,(32-i*6)*k,0);

/* parçacıklar */
const N=220,pp=new Float32Array(N*3).fill(-99),pc=new Float32Array(N*3),pv=[],pg=new T.BufferGeometry();let pi=0;
pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));
const points=new T.Points(pg,new T.PointsMaterial({size:.2,vertexColors:true}));points.frustumCulled=false;scene.add(points);
function burst(v,hex,n,sp,up){const c=new T.Color(hex);while(n--){const i=pi++%N;pp.set([v.x,v.y,v.z],i*3);pc.set([c.r,c.g,c.b],i*3);pv[i]=[rnd(-sp,sp),rnd(0,up),rnd(-sp,sp),rnd(.3,.8)]}}
function particles(dt){for(let i=0;i<N;i++){const v=pv[i];if(!v)continue;v[3]-=dt;v[1]-=14*dt;if(v[3]<0){pp[i*3+1]=-99;pv[i]=null;continue}for(let k=0;k<3;k++)pp[i*3+k]+=v[k]*dt}pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true}

/* ses ve müzik */
let ac,mute=false,beat=0,next=0;
function beep(f,to,t,v,type,at){if(!ac||mute)return;const o=ac.createOscillator(),a=ac.createGain(),n=at||ac.currentTime;o.type=type||'triangle';o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+t);a.gain.setValueAtTime(v,n);a.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(a);a.connect(ac.destination);o.start(n);o.stop(n+t)}
const BASS=[55,55,65.4,55,73.4,65.4,55,49],MEL=[220,262,294,330,392,330,294,262];
setInterval(()=>{if(!ac||state!=='run')return;if(next<ac.currentTime)next=ac.currentTime;
  while(next<ac.currentTime+.15){const b=beat%16;if(b%4===0)beep(150,40,.18,.35,'sine',next);if(b%4===2||b===15)beep(210,90,.09,.14,'triangle',next);if(b%2===0)beep(BASS[(beat>>3)%8],BASS[(beat>>3)%8],.2,.09,'sawtooth',next);if((beat>>5)%2&&b%3===0)beep(MEL[(beat*3>>2)%8],MEL[(beat*3>>2)%8],.25,.06,'square',next);beat++;next+=60/(110+speed*2)/2}},30);

/* ekran efektleri, bildirim, ateş böcekleri, zaman döngüsü */
const el=(css,ref)=>{const e=document.createElement('div');e.style.cssText='position:fixed;pointer-events:none;'+css;document.body.insertBefore(e,ref);return e};
const lines=el('inset:0;opacity:0;background:repeating-conic-gradient(#fff0 0deg 5deg,#fff6 5.4deg,#fff0 5.8deg 11deg);-webkit-mask:radial-gradient(#0000 35%,#000 75%);mask:radial-gradient(#0000 35%,#000 75%)',$('hud'));
const msg=el('top:33%;width:100%;text-align:center;font:bold 32px Georgia,serif;color:#ffe08a;text-shadow:0 3px 12px #000;opacity:0;transition:opacity .25s',$('ov'));
let msgT,squash=0,zone=0,frame=0,si=.95,hi=.75;
function say(t){msg.textContent=t;msg.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>msg.style.opacity=0,1100)}
const FN=140,fp=new Float32Array(FN*3).map((_,i)=>i%3===1?rnd(-1,9):rnd(-30,30)),fgeo=new T.BufferGeometry();
fgeo.setAttribute('position',new T.BufferAttribute(fp,3));
const flies=new T.Points(fgeo,new T.PointsMaterial({size:.3,map:glowT,color:0xffd27a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));flies.frustumCulled=false;scene.add(flies);
const TH=[['GÜN BATIMI',0xd99a78,0x17294a,0x7d6488,0xf0b37c,0xffc27a,.95,.75],['GECE',0x1d2c4d,0x040817,0x152043,0x34497a,0x8fb0ff,.6,.55],['ŞAFAK',0xc7a0b4,0x33406e,0x9a7fae,0xffc4a0,0xffd0c0,.8,.72],['ÖĞLE',0xaed4d6,0x2f74b8,0x6fb0dc,0xcfeaf0,0xfff2d8,.95,.78]];
const cur=TH[0].slice(1,6).map(c=>new T.Color(c)),tmp=new T.Color();
function theme(dt,p){
  const z=(dist/500)|0,t=TH[z%4],k=Math.min(1,dt*.9),hex=i=>'#'+cur[i].getHexString();
  if(z!==zone){zone=z;if(z&&state==='run')say(z*500+' m · '+t[0])}
  cur.forEach((c,i)=>c.lerp(tmp.set(t[i+1]),k));si+=(t[6]-si)*k;hi+=(t[7]-hi)*k;
  scene.fog.color.copy(cur[0]);sun.color.copy(cur[4]);sun.intensity=si;hemi.intensity=hi;halo.material.color.copy(cur[4]);
  fm[0].color.copy(cur[0]).multiplyScalar(.7);fm[1].color.copy(cur[0]).multiplyScalar(.82);
  ['low','top','mid','hor'].forEach((n,i)=>skyU[n].value.copy(cur[i]));skyU.night.value+=((z%4===1?1:0)-skyU.night.value)*k;skyU.t.value=time;rim.color.copy(cur[4]);fallT.offset.y=time*1.3;
  for(let i=0;i<FN*3;i+=3){for(const[j,c]of[[i,p.x],[i+2,p.z]]){if(fp[j]-c>30)fp[j]-=60;else if(c-fp[j]>30)fp[j]+=60}fp[i+1]+=Math.sin(time*3+i)*dt*.5}
  fgeo.attributes.position.needsUpdate=true;flies.material.opacity=z%4===1?1:.55;
  lines.style.opacity=state==='run'?Math.max(0,Math.min(.6,(speed-19)/16)):0;lines.style.transform=`scale(1.3) rotate(${(Math.random()*9)|0}deg)`;
}
/* gökyüzü (bulut, yıldız), ön ışık */
const skyU={top:{value:new T.Color(0x17294a)},mid:{value:new T.Color(0x7d6488)},hor:{value:new T.Color(0xf0b37c)},low:{value:new T.Color(0xd99a78)},night:{value:0},t:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(250,24,16),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,
vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 top,mid,hor,low;uniform float night,t;varying vec3 v;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(v);float y=d.y;
vec3 c=mix(low,hor,smoothstep(0.,.06,y));c=mix(c,mid,smoothstep(.06,.22,y));c=mix(c,top,smoothstep(.22,.65,y));
vec2 p=d.xz/(abs(y)+.15)*1.8+vec2(t*.02,0.);float k=n(p)*.6+n(p*2.3)*.28+n(p*5.)*.12;
c=mix(c,mix(hor,vec3(1.),.3),smoothstep(.48,.78,k)*smoothstep(.03,.12,y)*.65*(1.-night*.75));
c+=step(.997,h(floor(d.xz/(abs(y)+.3)*200.)))*night*smoothstep(.06,.25,y);
gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-1;scene.add(sky);
const rim=new T.DirectionalLight(0xffc27a,.4);scene.add(rim,rim.target);
const tmp3=new T.Vector3(),look=new T.Vector3();let mix=0,stepN=0;
/* yol */
let segs=[],state='menu',speed=16,dist=0,coins=0,best=0,stumble=0,queued=false,yaw=0,heading=0,time=0,mag=0,shield=0,safe=0,intro=0,shake=0,P;
try{best=+localStorage.getItem('sarkac.best')||0}catch(e){}
const pos=(s,u,l,y)=>{const a=s.a,f=Math.sin(a),c=Math.cos(a);return new T.Vector3(s.x+f*u+c*l,y||0,s.z-c*u+f*l)};
function decor(g,u,side){
  const x=side*rnd(5.6,9),z=-u,t=pick(['pillar','tree','tree','rock','ruin']);
  if(t==='pillar'){const h=rnd(8,13);mesh(g,G.cyl,M.wall,x,-7+h/2,z,1.3,h,1.3);box(g,M.wall,x,-7+h,z,1.9,.5,1.9);if(h>10)mesh(g,G.rock,M.leaf,x,-6.6+h,z,1.3,.8,1.3)}
  else if(t==='tree'){const h=rnd(7,11),top=-7+h;mesh(g,G.taper,M.wood,x,-7+h/2,z,.8,h,.8);for(let i=0;i<7;i++){const l=mesh(g,G.leaf,i%2?M.leaf:M.leaf2,x,top,z);l.rotation.set(0,i*.9,1.25+rnd(-.2,.35),'YXZ')}}
  else if(t==='rock'){mesh(g,G.rock,M.rock,x,-6.5,z,rnd(2,4),rnd(2,5),rnd(2,4));mesh(g,G.rock,M.leaf,x+1,-6.8,z+1.5,2,1.2,2)}
  else{box(g,M.wall,x+side*2,-2,z,3,10,3);mesh(g,G.box,M.fall,x+side*2,-2,z+1.54,1.7,10,.05,0);box(g,M.wall,x+side*2,3.4,z,3.8,.8,3.8);box(g,M.wall,x+side*2,4.6,z,2,1.6,2)}
}
function torch(g,x,z){box(g,M.wall,x,.6,z,.45,1.2,.45);mesh(g,G.cyl,M.gold,x,1.28,z,.6,.18,.6);const f=mesh(g,G.cone,M.flame,x,1.7,z,.45,.75,.45,0);f.userData.fl=rnd(0,9);f.userData.dyn=true;glow(g,0xff7a22,3,x,1.75,z);return f}
function makeSeg(x,z,d,first){
  const s={x,z,d,a:d*PI/2,len:2*((rnd(36,58))|0),turn:pick([-1,1]),bridge:!first&&Math.random()<.3,blades:[],obs:[],coins:[],gaps:[],items:[],flames:[],g:new T.Group()},g=s.g;
  g.position.set(x,0,z);g.rotation.y=-s.a;scene.add(g);
  const coin=(u,l,y)=>{const m=mesh(g,G.coin,M.gold,l*2,y,-u,1,1,1,0);m.userData.dyn=true;s.coins.push({m,u})};
  let u=first?34:20;
  while(u<s.len-16){
    u=2*Math.round(u/2);
    let t=first&&u===34?'swing':pick(['root','arch','block','block','gap','coin','swing','blade','fire']);const l=pick([-1,0,1]);
    if(t==='swing'){
      if(u>s.len-32)t='root';
      else{s.gaps.push([u,u+20,true]);for(let i=1;i<8;i++)coin(u+i*2.5,0,.9-2.2*Math.sin(PI*i/8));
        for(const e of[-4.6,4.6])box(g,M.wood,e,1,-u-10,.8,16,.8);box(g,M.wood,0,9,-u-10,10.4,.8,.8);mesh(g,G.ring,M.gold,0,8.4,-u-10);
        u+=20+(rnd(15,21)|0);continue}
    }
    const ob=(t,l)=>{const o={t,u,l,ph:rnd(0,6)};s.obs.push(o);const X=l*2,Z=-u;
      if(t==='fire'){box(g,M.beast,0,.08,Z,5.8,.16,1.3,0);for(let i=-2;i<3;i++){const f=mesh(g,G.cone,M.flame,i*1.15,.6,Z,.8,.9,.8,0);f.userData.fl=i*2;f.userData.dyn=true;s.flames.push(f);glow(g,0xff6a1a,1.7,i*1.15,.6,Z)}}
      else if(t==='blade'){for(const e of[-4.4,4.4])box(g,M.wall,e,.9,Z,.9,13.8,.9);box(g,M.wood,0,7.6,Z,10,.7,.8);const pv=new T.Group();pv.position.set(0,7.2,Z);g.add(pv);box(pv,M.wood,0,-2.9,0,.22,5.8,.22);mesh(pv,G.cyl,M.metal,0,-5.9,0,2.2,.2,2.2).rotation.x=PI/2;mesh(pv,G.cyl,M.gold,0,-5.9,0,.6,.34,.6).rotation.x=PI/2;s.blades.push({pv,ph:o.ph})}
      else if(t==='block'){box(g,M.wall,X,1.3,Z,1.7,2.6,1.1);box(g,M.wall,X,2.75,Z,2,.35,1.4);for(const e of[-.35,.35])box(g,M.eye,X+e,1.9,Z+.58,.28,.14,.05,0);mesh(g,G.rock,M.leaf,X+.5,3,Z,.9,.5,.9)}
      else if(t==='root'){const r=mesh(g,G.taper,M.wood,0,.34,Z,.7,6.6,.7);r.rotation.z=PI/2;for(let i=-2;i<3;i++)mesh(g,G.rock,M.leaf2,i*1.3+rnd(-.3,.3),.65,Z,.45,.3,.45)}
      else{for(const e of[-3.2,3.2])box(g,M.wall,e,1.8,Z,.8,3.6,1);box(g,M.wall,0,2.05,Z,7.2,1.4,1);box(g,M.gold,0,1.42,Z+.02,6,.14,1.02);for(let i=-2;i<3;i++)mesh(g,G.cone,M.leaf,i*1.1,1.15,Z+.4,.4,.7,.3).rotation.x=PI}};
    if(t==='gap')s.gaps.push([u,u+4]);
    else if(t==='block'){ob(t,l);if(Math.random()<.5)ob(t,pick([-1,0,1].filter(v=>v!==l)))}
    else if(t!=='coin')ob(t,0);
    const cl=pick([-1,0,1].filter(v=>t!=='block'||!s.obs.some(o=>o.u===u&&o.l===v)));
    for(let i=-3;i<=3;i++)coin(u+i*1.4,cl,t==='gap'||t==='root'||t==='fire'?.9+1.5*(1-i*i/9):.9);
    u+=rnd(15,21);
  }
  if(!first&&Math.random()<.55){const k=pick(['mag','shield']),U=s.len-9,m=mesh(g,k==='mag'?G.ring:G.rock,k==='mag'?M.mag:M.leaf2,0,1.2,-U);s.items.push({k,u:U,m});m.userData.dyn=true;glow(m,k==='mag'?0x44d8ff:0x66ff55,3,0,0,0);}
  /* zemin: boşluklar arasında parçalar */
  let a=first?-12:3;
  for(const q of[...s.gaps,[s.len+3]]){const L=q[0]-a;if(L>0){
    if(s.bridge){for(let v=a+.4;v<q[0]-.3;v+=.75)box(g,M.wood,0,-.14,-v,6.2,.28,.68,0);const L2=Math.min(q[0],s.len-3.5)-a;
      for(const e of[-3,3]){box(g,M.wood,e,-.45,-a-L/2,.35,.35,L);if(L2>0){box(g,M.wood,e,1.1,-a-L2/2,.12,.12,L2);for(let v=a+.5;v<a+L2;v+=4)box(g,M.wood,e,.45,-v,.26,1.5,.26)}}}
    else{const geo=new T.BoxGeometry(6,1,L),uv=geo.attributes.uv;for(let i=8;i<12;i++)uv.setY(i,uv.getY(i)*L/6);
    mesh(g,geo,M.path,0,-.5,-a-L/2,1,1,1,0).userData.own=true;
    box(g,M.wall,0,-1.35,-a-L/2,6.5,.7,L,0)}
    for(let v=a+2;v<q[0];v+=8)box(g,M.wall,0,-4.4,-v,4.4,5.4,1.6,0);
    if(!s.bridge)for(let v=a+.7;v<Math.min(q[0]-.5,s.len-3.5);v+=2.6)for(const e of[-2.95,2.95])if(Math.random()<.7)box(g,M.wall,e,rnd(.05,.2),-v,.4,.5,rnd(1,2))}
    a=q[1]}
  for(let v=12;v<s.len-12;v+=7)for(const e of[-1,1])if(Math.random()<.8)decor(g,v+rnd(-2,2),e);
  for(let v=14;v<s.len-6;v+=22)if(!s.gaps.some(q=>v>q[0]-2&&v<q[1]+2))for(const e of[-3.35,3.35])s.flames.push(torch(g,e,-v));
  for(let v=26;v<s.len-14;v+=28)if(!s.gaps.some(q=>v>q[0]-12&&v<q[1]+5)){
    for(const e of[-4.1,4.1]){box(g,M.wall,e,.5,-v,1.3,13,1.3);box(g,M.wall,e,7.1,-v,1.8,.5,1.8)}
    box(g,M.wall,0,7.8,-v,10.4,1.2,1.4);box(g,M.wall,0,8.9,-v,6,1,1.1);box(g,M.gold,0,7.8,-v+.75,1.1,.9,.15,0);
    for(let i=-3;i<=3;i+=1.2)mesh(g,G.cone,Math.random()<.5?M.leaf:M.leaf2,i,6.7,-v,.3,rnd(.7,1.6),.3,0).rotation.x=PI}
  /* köşe tapınağı ve yön oku */
  const Z=-s.len-4.4;box(g,M.wall,0,0,Z,8,12,2);box(g,M.wall,0,6.5,Z,10,1,2.6);box(g,M.wall,0,7.8,Z,6,1.8,2);
  for(const e of[-1,1])box(g,M.gold,0,3+e*.55,Z+1.05,2,.4,.15,0).rotation.z=-e*s.turn*.7;
  for(const e of[-3,3])s.flames.push(torch(g,e,Z+1.4));
  bake(g);return s;
}
/* sabit parçaları malzemeye göre tek ağda birleştir: akıcılık */
function bake(g){
  const by=new Map();
  for(const m of[...g.children]){
    if(!m.isMesh||m.userData.dyn)continue;m.updateMatrix();
    const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrix);
    const key=m.material.uuid+m.castShadow;if(!by.has(key))by.set(key,{mat:m.material,cast:m.castShadow,list:[]});
    by.get(key).list.push(q);g.remove(m);if(m.userData.own)m.geometry.dispose();
  }
  for(const{mat,cast,list}of by.values()){
    const out=new T.BufferGeometry();
    for(const[n,size]of[['position',3],['normal',3],['uv',2]]){
      const arr=new Float32Array(list.reduce((a,q)=>a+q.attributes[n].array.length,0));let o=0;
      for(const q of list){arr.set(q.attributes[n].array,o);o+=q.attributes[n].array.length}
      out.setAttribute(n,new T.BufferAttribute(arr,size));
    }
    list.forEach(q=>q.dispose());
    const m=new T.Mesh(out,mat);m.castShadow=cast;m.receiveShadow=true;m.userData.own=true;g.add(m);
  }
}
function drop(s){scene.remove(s.g);s.g.traverse(o=>{if(o.userData.own)o.geometry.dispose()})}
function extend(){while(segs.length<3){const a=segs[segs.length-1],p=pos(a,a.len,0);segs.push(makeSeg(p.x,p.z,a.d+a.turn))}}

/* karakter */
function limb(p,x,y,m1,m2,len){const a=new T.Group();a.position.set(x,y,0);p.add(a);mesh(a,G.taper,m1,0,-len/2,0,.24,len,.24);const b=new T.Group();b.position.y=-len;a.add(b);mesh(b,G.taper,m2,0,-len/2,0,.19,len,.19);return[a,b]}
const hero=new T.Group(),body=new T.Group();hero.add(body);scene.add(hero);
mesh(body,G.taper,M.shirt,0,1.3,0,.62,.78,.42).rotation.x=PI;box(body,M.boot,0,.93,0,.52,.14,.34);box(body,M.wood,0,1.38,.27,.4,.5,.22);
mesh(body,G.ball,M.skin,0,1.96,0,.44);mesh(body,G.ball,M.hair,0,2.05,.05,.48,.38,.48);mesh(body,G.cyl,M.scarf,0,1.69,0,.38,.14,.38);
const tail=[0,1,2,3].map(i=>box(body,M.scarf,.1,1.68,.3+i*.24,.2-i*.03,.07,.28));
const legs=[-.17,.17].map(x=>{const l=limb(body,x,.95,M.pant,M.pant,.48);box(l[1],M.boot,0,-.46,-.07,.22,.16,.36);return l});
const arms=[-.42,.42].map(x=>{const a=limb(body,x,1.62,M.shirt,M.skin,.4);mesh(a[1],G.ball,M.skin,0,-.44,0,.17);return a});
const bubble=mesh(hero,G.ball,M.shield,0,1.1,0,2.2,2.5,2.2,0);bubble.castShadow=false;
const rope=mesh(scene,G.cyl,M.wood,0,0,0,.08,1,.08);
/* kovalayan taş canavar */
const beast=new T.Group();scene.add(beast);
mesh(beast,G.rock,M.beast,0,1.3,0,1.7,1.8,1.4);mesh(beast,G.rock,M.beast,0,2.4,-.5,1.05);
for(const e of[-1,1]){mesh(beast,G.ball,M.eye,e*.22,2.5,-1.1,.17,.1,.1,0);mesh(beast,G.cone,M.shirt,e*.48,3,-.5,.26,.8,.26).rotation.z=-e*.55}
const bArms=[-1.15,1.15].map(x=>{const a=limb(beast,x,2,M.beast,M.beast,.9);a[0].scale.set(2,1,2);return a});
for(let i=0;i<3;i++)box(beast,M.eye,0,1+i*.42,.78,.8-i*.18,.09,.09,0);glow(beast,0xff4a10,2.4,0,1.5,.9);

function reset(){
  segs.forEach(drop);segs=[makeSeg(0,0,0,true)];extend();
  P={u:0,l:0,lane:0,y:0,vy:0,slide:0,jbuf:0,hook:null,fall:false,bz:12};
  speed=16;dist=coins=stumble=mag=shield=safe=shake=yaw=heading=0;queued=false;intro=2.6;pv.length=0;pp.fill(-99);
}
const hanging=()=>P.hook&&P.u>=P.hook[0]-.5;
const hookable=()=>!P.hook&&segs[0].gaps.find(q=>q[2]&&P.u>q[0]-speed*.42&&P.u<q[0]+2.5);
function act(a){
  if(state!=='run')return;
  const s=segs[0],q=(a==='hook'||a==='up')&&hookable();
  if(q){P.hook=q;beep(200,800,.18,.2,'sawtooth');return}
  if(a==='hook'||(hanging()&&(a==='up'||a==='down')))return;
  if(a==='left'||a==='right'){
    const v=a==='left'?-1:1;
    if(v===s.turn&&s.len-P.u<speed*.95){queued=true;beep(420,700,.12,.12)}
    else{P.lane=Math.max(-1,Math.min(1,P.lane+v));beep(300,380,.07,.08)}
  }else if(a==='up')P.jbuf=.18;
  else{P.slide=.7;if(P.y>0)P.vy=-18;beep(240,90,.2,.1,'sawtooth')}
}
const KEY={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',Space:'up',ArrowDown:'down',KeyS:'down',KeyE:'hook',ShiftLeft:'hook'};
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')return pause();if(e.code==='Enter'&&state!=='run'){e.preventDefault();return start()}if(KEY[e.code]){e.preventDefault();act(KEY[e.code])}});
let sw=null;
cv.addEventListener('pointerdown',e=>sw=[e.clientX,e.clientY]);
addEventListener('pointermove',e=>{if(!sw)return;const x=e.clientX-sw[0],y=e.clientY-sw[1];if(Math.max(Math.abs(x),Math.abs(y))<24)return;sw=null;act(Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down'))});
addEventListener('pointerup',()=>{if(sw)act('hook');sw=null});
function start(){const A=window.AudioContext||window.webkitAudioContext;if(!ac&&A)ac=new A();if(ac)ac.resume();if(state!=='pause')reset();state='run';$('ov').classList.add('off')}
function show(t,p,b){$('ot').textContent=t;$('op').textContent=p;$('go').textContent=b;$('ov').classList.remove('off')}
function pause(){if(state!=='run')return;state='pause';show('MOLA','Hazır olunca devam et.','DEVAM')}
$('go').onclick=e=>{e.target.blur();start()};$('pb').onclick=e=>{e.target.blur();pause()};
$('mu').onclick=e=>{e.target.blur();mute=!mute;e.target.style.opacity=mute?.45:1};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const score=()=>(dist|0)+coins*10;
function die(why,fall){
  if(!fall&&(safe>0||shield>0)){if(shield>0){shield=0;safe=1;shake=.5;burst(hero.position,0x8dff7a,40,6,7)}return}
  state='dead';P.fall=!!fall;shake=.8;beep(180,40,.7,.35,'sawtooth');
  navigator.vibrate&&navigator.vibrate(120);const sc=score(),nb=sc>best;if(nb){best=sc;try{localStorage.setItem('sarkac.best',best)}catch(e){}}
  setTimeout(()=>{if(state==='dead')show(why,(nb?'★ Yeni rekor! ★ ':'')+sc+' puan, '+(dist|0)+' m. Rekor '+best+'.','TEKRAR KOŞ')},1100);
}
function step(dt){
  let s=segs[0];
  speed=Math.min(33,speed+dt*.18);const v=speed*dt;P.u+=v;dist+=v;
  P.l+=(P.lane*2-P.l)*Math.min(1,dt*15);P.slide-=dt;P.jbuf-=dt;stumble-=dt;mag-=dt;shield-=dt;safe-=dt;intro-=dt;
  if(hanging()){
    const q=P.hook,t=Math.max(0,Math.min(1,(P.u-q[0])/20));P.y=-2.2*Math.sin(PI*t);P.vy=P.slide=P.jbuf=0;
    if(t>=1){P.hook=null;P.y=.01;P.vy=7;coins+=5;beep(500,1000,.2,.15);say('SARKAÇ! +50')}
  }else{
    if(P.jbuf>0&&P.y<=0){P.vy=11.5;P.y=.01;P.slide=P.jbuf=0;beep(260,520,.15,.12)}
    if(P.y>0){P.vy-=34*dt;P.y=Math.max(0,P.y+P.vy*dt);if(!P.y){squash=1;burst(hero.position,0xd9c29a,18,3,3.5)}}
  }
  if(queued&&P.u>=s.len){const u=s.turn*P.l,l=-s.turn*(P.u-s.len);heading+=s.turn*PI/2;drop(segs.shift());extend();P.u=u;P.l=l;P.lane=0;queued=false;s=segs[0]}
  if(P.u>s.len+2.8){die('Köşede duvara çarptın',true);P.fall=false;return}
  if(s.gaps.some(q=>q[2]?P.hook!==q&&P.u>q[0]+2.5&&P.u<q[1]-.3:!P.hook&&P.y<=0&&P.u>q[0]+.3&&P.u<q[1]-.3))return die('Uçuruma düştün',true);
  for(const o of s.obs){
    if(o.done||Math.abs(o.u-P.u)>.7)continue;
    if(o.t==='block'&&Math.abs(P.l-o.l*2)<1.35){o.done=true;die('Putlara çarptın')}
    else if(o.t==='arch'&&P.slide<=0){o.done=true;die('Kemere çarptın')}
    else if(o.t==='fire'&&P.y<.7){o.done=true;die('Alevlere kapıldın')}
    else if(o.t==='blade'&&Math.abs(Math.sin(Math.sin(time*1.8+o.ph)*.75)*5.9-P.l)<1.15){o.done=true;die('Sarkaç bıçağı biçti')}
    else if(o.t==='root'&&P.y<.6){o.done=true;if(stumble>0)die('Canavar yakaladı');else{stumble=6;speed=Math.max(15,speed-4);shake=.6;beep(140,60,.3,.3,'square');say('CANAVAR YAKLAŞIYOR!')}}
    if(state!=='run')return;
  }
  for(const c of s.coins){
    if(c.got)continue;const p=c.m.position;
    if(mag>0&&c.u-P.u<13&&c.u-P.u>-3){const k=Math.min(1,dt*12);c.u+=(P.u-c.u)*k;p.z=-c.u;p.x+=(P.l-p.x)*k;p.y+=(P.y+.9-p.y)*k}
    if(Math.abs(c.u-P.u)<.9&&Math.abs(p.x-P.l)<1&&Math.abs(p.y-P.y-.9)<1.2){c.got=true;c.m.visible=false;coins++;burst(c.m.getWorldPosition(new T.Vector3()),0xffd24a,6,2,3);beep(880+coins%8*60,1700,.09,.07,'sine')}
  }
  for(const i of s.items)if(!i.got&&Math.abs(i.u-P.u)<1&&Math.abs(P.l)<1.2){i.got=true;i.m.visible=false;if(i.k==='mag')mag=9;else shield=9;say(i.k==='mag'?'MIKNATIS':'KALKAN');burst(hero.position,0xffffff,30,5,6);beep(400,1600,.4,.2)}
}
const camP=new T.Vector3(),UP=new T.Vector3(0,1,0),dirv=new T.Vector3();
function render(dt){
  const s=segs[0];yaw+=(heading-yaw)*Math.min(1,dt*12);
  if(state==='dead'&&P.fall&&P.y>-9){P.vy-=30*dt;P.y+=P.vy*dt;P.u+=speed*dt*.25;if(P.y<=-7)burst(pos(s,P.u,P.l,-6.5),0xbfe8e8,80,5,11)}
  const p=pos(s,P.u,P.l,P.y),f=dirv.set(Math.sin(yaw),0,-Math.cos(yaw));
  hero.position.copy(p);hero.rotation.y=-yaw;
  const hang=hanging(),air=P.y>.02,low=P.slide>0&&!air,t=dist*1.25,run=state==='run';
  body.rotation.x=low?1.15:state==='dead'&&!P.fall?1.4:run?-.17:0;body.position.y=low?.35:run&&!air?Math.abs(Math.sin(t))*.09:0;body.position.z=low?-.6:0;
  squash=Math.max(0,squash-dt*5);body.scale.set(1+squash*.12,1-squash*.2,1+squash*.12);body.rotation.z=run?(P.l-P.lane*2)*.13:0;
  legs.forEach((L,i)=>{const a=Math.sin(t+i*PI);L[0].rotation.x=low?.2:hang?.5+i*.3:air?(i?1.1:-.3):run?a*.95:0;L[1].rotation.x=low?-.2:hang||air?-1.1:run?-Math.max(0,Math.cos(t+i*PI))*1.5:0});
  arms.forEach((A,i)=>{A[0].rotation.x=hang?PI*.95:air?1.8:run&&!low?-Math.sin(t+i*PI)*.9:0;A[0].rotation.z=(i?1:-1)*(air&&!hang?.5:.08);A[1].rotation.x=hang?0:1.2});
  tail.forEach((m,i)=>{m.position.y=1.68+Math.sin(time*14-i)*.05*i;m.position.x=.1+Math.sin(time*9-i)*.04*i});
  bubble.visible=shield>0||safe>0;
  rope.visible=!!hang;
  if(hang){const a=pos(s,P.hook[0]+10,0,8.4),h=p.clone();h.y+=2.2;const d=a.clone().sub(h),L=d.length();rope.position.copy(h).addScaledVector(d,.5);rope.scale.y=L;rope.quaternion.setFromUnitVectors(UP,d.normalize())}
  const near=state==='menu'?12:state==='dead'&&!P.fall?1.5:stumble>0||intro>0?3.4:12;P.bz+=(near-P.bz)*Math.min(1,dt*3);
  beast.visible=P.bz<7&&!hang&&!(state==='dead'&&P.fall);beast.position.copy(pos(s,P.u-P.bz,P.l*.7+1.1*(near>2),Math.abs(Math.sin(t*.7))*.3));beast.rotation.y=-yaw;beast.scale.setScalar(.8);
  bArms.forEach((A,i)=>A[0].rotation.x=Math.sin(t*.7+i*PI)*1.1+.4);
  shake=Math.max(0,shake-dt*1.8);
  const tall=cam.aspect<1;
  camP.set(p.x-f.x*6,(tall?4.9:4.3)+(P.fall?0:P.y*.45),p.z-f.z*6);camP.x+=rnd(-1,1)*shake*.2;camP.y+=rnd(-1,1)*shake*.2;
  look.set(p.x+f.x*7,1+(P.fall?P.y*.5:P.y*.3),p.z+f.z*7);
  mix+=((state==='menu'?0:1)-mix)*Math.min(1,dt*3.5);
  if(mix<.999){const a=yaw+2.65+Math.sin(time*.25)*.45,k=1-mix;camP.lerp(tmp3.set(p.x-Math.sin(a)*5.6,2.3,p.z+Math.cos(a)*5.6),k);look.lerp(tmp3.set(p.x,.7,p.z),k)}
  cam.position.copy(camP);cam.lookAt(look);cam.rotateZ((heading-yaw)*.1);
  const fov=(tall?72:58)+(speed-16)*.6;if(Math.abs(cam.fov-fov)>.1){cam.fov=fov;cam.updateProjectionMatrix()}
  sun.position.set(p.x-12,22,p.z+9);sun.target.position.copy(p);
  water.position.x=p.x;water.position.z=p.z;waterT.offset.set(p.x/10+time*.03,-p.z/10);far.position.set(p.x,0,p.z);
  rim.position.set(p.x+f.x*20,7,p.z+f.z*20);rim.target.position.copy(p);sky.position.copy(cam.position);
  for(const g of segs){for(const b of g.blades)b.pv.rotation.z=Math.sin(time*1.8+b.ph)*.75;for(const c of g.coins)c.m.rotation.y=time*5+c.u*.4;for(const i of g.items)i.m.rotation.y=time*3;for(const m of g.flames)m.scale.y=.7+Math.sin(time*17+m.userData.fl)*.18+Math.random()*.12}
  if(run&&!air&&!low&&Math.random()<dt*14)burst(p,0xc9ae86,1,1,1.5);
  const ph=(t/PI)|0;if(run&&!air&&!low&&ph!==stepN){stepN=ph;beep(110,50,.07,.12,'sine')}
  theme(dt,p);particles(dt);if(hq)comp.render();else R.render(scene,cam);
}
let last=0;
function loop(ms){
  requestAnimationFrame(loop);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;
  if(state==='pause')return;time+=dt;
  ema+=(dt-ema)*.04;slow=ema>.027?slow+dt:0;if(slow>2.5)hq=false;
  if(state==='run'){const n=Math.ceil(dt/.012);for(let i=0;i<n&&state==='run';i++)step(dt/n)}
  render(dt);
  $('sc').textContent=score();$('dm').textContent=(dist|0)+' m';$('cn').textContent=coins;
  $('pw').firstChild.style.width=Math.max(0,mag,shield)/9*100+'%';
  const s=segs[0];$('hint').textContent=state!=='run'?'':hookable()?'DOKUN!':!queued&&s.len-P.u<speed*.95?(s.turn<0?'❮❮':'❯❯'):'';
}
reset();requestAnimationFrame(loop);
})();
