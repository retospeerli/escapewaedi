import {THREE as T,packedImage} from './engine.js?v=113';

// LV95, in Metern. Die Fluglinie läuft nach Norden, die Kamera blickt entlang -Z.
const gates=[
 [2693230,1225400,'Über der Sihl'],[2693650,1226567,'Hüttnersee'],
 [2692550,1227270,'Bergland'],[2691413,1227948,'Schönenberg'],
 [2692538,1228662,'Tanne'],[2692850,1229244,'Beichlen'],
 [2691950,1229940,'Wädenswiler Berg'],[2692528,1230651,'Herrlisberg'],
 [2693270,1231510,'Wädenswil'],[2692420,1232340,'Am See'],
 [2691300,1233910,'Halbinsel Au'],[2692150,1234560,'Zürichsee']
];
const start=1224310,end=gates.at(-1)[1],clamp=T.MathUtils.clamp;
const altitude=n=>480+980*Math.exp(-(n-start)/4400)+170*Math.exp(-(n-start)/800);
const solid=color=>new T.MeshStandardMaterial({color,roughness:.46,metalness:.1});
const flat=color=>new T.MeshBasicMaterial({color,toneMapped:false});
function add(parent,geometry,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;
}
function glider(){
  const plane=new T.Group(),white=solid(0xfff9ec),red=solid(0xf32a39),glass=solid(0x144365);
  function body(x,y,z,a,b,c,m){
    const o=add(plane,new T.SphereGeometry(1,32,16),m,x,y,z);o.scale.set(a,b,c);
  }
  body(0,0,-12,8,8,36,white);body(0,6,-17,6.1,5.6,17,glass);
  const tail=add(plane,new T.CylinderGeometry(2.2,6,55,16),white,0,0,24);
  tail.rotation.x=Math.PI/2;
  body(0,9,45,2,14,7,red);
  for(const side of [-1,1]){
    // Trapezflügel mit V-Stellung und abgesetzten roten Randbögen.
    function wing(a,b,span,y,z,chord,mat){
      const xyz=[];
      for(const t of [a,b]){
        const x=side*span*t,h=y+span*.085*t,f=z+chord*.72*t;
        xyz.push(x,h,f,x,h,f+chord*(1-.62*t),x,h+chord*.16,f+chord*.35);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setIndex([0,2,3,2,5,3,2,1,5,1,4,5,0,3,1,1,3,4,3,5,4,0,1,2]);
      if(side<0)geo.index.array.reverse();
      geo.computeVertexNormals();mat.side=T.DoubleSide;add(plane,geo,mat);
    }
    wing(0,.72,104,1,-12,22,white);wing(.72,1,104,1,-12,22,red);
    wing(0,1,25,19,38,10,red);
    for(const [w,h] of [[10,3],[3,10]]){
      const cross=add(plane,new T.BoxGeometry(w,.55,h),white,side*86,10.75,6);
      cross.rotation.z=side*.085;
    }
  }
  return plane;
}
async function landscape(scene){
  const path='./assets/reliefs/nord.json',packed=document.getElementById('vectors');
  const data=packed?JSON.parse(JSON.parse(packed.textContent)[path]):await (await fetch(path)).json();
  const {cols,rows,bbox_lv95:[w,s,e,n],values_mm:heights}=data;
  const image='./assets/tutorial/1.png';
  const tex=await new T.TextureLoader().loadAsync(packedImage(image)||image);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const geo=new T.PlaneGeometry(e-w,n-s,cols,rows);geo.rotateX(-Math.PI/2);
  for(let i=0;i<heights.length;i++){
    geo.attributes.position.setY(i,heights[i]*(e-w)/400);
    geo.attributes.uv.setY(i,Math.min(1,geo.attributes.uv.getY(i)*(n-s)/(1235210.135-s)));
  }
  geo.computeVertexNormals();
  add(scene,geo,new T.MeshLambertMaterial({map:tex}),0,0,start-(n+s)/2);
  const sky=add(scene,new T.SphereGeometry(11000,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.78,.87,.949),vec3(.16,.57,.92),smoothstep(.005,.32,h)),1.);}'
  }));
  return sky;
}
export async function bonusFlight(engine,player){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,2,14000);
  const sky=await landscape(scene),plane=glider();
  if(engine.state!=='won'||document.getElementById('success').hidden)return;
  engine.setTask(null,'');
  plane.scale.setScalar(1.32);
  const trails=[-1,1].map(side=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(3*26),3));
    const line=new T.Line(g,new T.LineBasicMaterial({color:0xfffefa,transparent:true,opacity:.55,depthWrite:false}));
    line.frustumCulled=false;scene.add(line);
    return {line,side,samples:[]};
  });
  const sun=new T.DirectionalLight(0xffefcd,1.85);sun.position.set(-4,9,-3);
  scene.add(plane,sun,new T.HemisphereLight(0xe2f7ff,0xa0aeb9,1.75));
  scene.fog=new T.Fog(0xc7def2,840,3800);
  const root=document.createElement('section');root.id='flight';
  root.innerHTML=`<div class="flightBar"><div><small>WÄDENSWIL &nbsp; / &nbsp; SEGLER 01</small><b class="route"></b></div><div class="flightStats"></div>
    <button class="pause">Pause</button><button class="exit">Zurück</button></div>
    <div class="track"><i></i></div><div class="target"></div><div class="pop"></div>
    <footer>← → &nbsp; Steuern &nbsp; · &nbsp; ↑ &nbsp; Schneller &nbsp; · &nbsp; ↓ &nbsp; Bremsen</footer>
    <div class="flightPanel"><div class="tag">BONUSFLUG &nbsp; / &nbsp; 12 RINGE</div><h2>Vom Höhronen<br>zum Zürichsee</h2>
    <p>Fliege durch die goldenen Ringe. Je näher du der Mitte kommst, desto mehr Punkte gibt es.</p>
    <p class="muted">Steuere mit ← und → oder A und D. Auf dem Touchscreen hältst du die linke oder rechte Bildschirmhälfte gedrückt. Die Höhe hält dein Segler selbst.</p>
    <button class="go">Abheben</button></div>`;
  document.body.append(root);
  const q=s=>root.querySelector(s),panel=q('.flightPanel'),keys=new Set();
  const orange=flat(0xffac19),light=flat(0xfff5a1),outline=flat(0x9a4a0a);
  const rings=gates.map(([e,n])=>{
    const group=new T.Group();group.position.set(e-2692227,altitude(n),start-n);
    add(group,new T.TorusGeometry(215,17,10,72),outline,0,0,-10);
    add(group,new T.TorusGeometry(215,13,12,72),orange);
    for(let j=0;j<8;j++)add(group,new T.TorusGeometry(215,14,8,5,.23),light).rotation.z=j*Math.PI/4;
    scene.add(group);return group;
  });
  const star=new T.OctahedronGeometry(24);
  const gem=add(scene,star,light);
  const sparks=Array.from({length:64},(_,i)=>{
    const m=add(scene,new T.BoxGeometry(6,13,3),[light,orange,flat(0x36ffce),flat(0xff605d)][i%4]);
    m.visible=false;return m;
  });
  let state='ready',x,n,vx,speed,next,hits,points,clock,burst=-5,last=0,touch=0,best=0;
  const record='waedi-flight-'+player,abort=new AbortController();
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
  try{best=Number(localStorage.getItem(record))||0;}catch{}
  let audio;
  function chime(f){
    if(!audio)return;
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
    o.frequency.value=f;g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.001,t+.38);
    o.connect(g).connect(audio.destination);o.start();o.stop(t+.4);
  }
  function clear(){keys.clear();touch=0;}
  function reset(){
    for(const trail of trails)trail.samples.length=0;
    clear();x=1003;n=start;vx=0;speed=190;next=hits=points=clock=0;burst=-5;
    q('.pop').hidden=true;rings.forEach(m=>m.visible=true);gem.visible=true;
    updateHud();
  }
  function updateHud(){
    q('.route').textContent=gates[next]?.[2]||'Im Ziel!';
    q('.flightStats').textContent=hits+' / 12 Ringe · '+points+' P.';
  }
  function play(){
    if(state==='finish')reset();
    if(!audio&&window.AudioContext)try{audio=new AudioContext();}catch{}
    audio?.resume();panel.hidden=true;state='play';q('.pause').hidden=false;
    q('footer').hidden=false;last=performance.now();chime(523);
  }
  function pause(){
    clear();if(state!=='play')return;
    state='pause';panel.hidden=false;q('.pause').hidden=true;
    panel.innerHTML='<div class="tag">FLUGPAUSE</div><h2>Bereit?</h2><button class="go">Weiterfliegen</button>';
  }
  function finish(){
    clear();q('.pop').hidden=true;state='finish';best=Math.max(best,points);
    try{localStorage.setItem(record,String(best));}catch{}
    panel.hidden=false;q('.pause').hidden=true;q('footer').hidden=true;
    const award=hits>=10?'Gold':hits>=7?'Silber':hits>=4?'Bronze':'Flugabzeichen';
    panel.innerHTML=`<div class="tag">ZIEL ERREICHT &nbsp; / &nbsp; ZÜRICHSEE</div>
      <div class="medal" style="--metal:${hits>=10?'#ffcf55':hits>=7?'#d9ebff':hits>=4?'#f9a666':'#78e9df'}">✦</div>
      <h2></h2><p>${hits} von 12 Ringen · ${points} Punkte<br>Persönlicher Rekord · ${best} Punkte</p>
      <button class="go">Noch einmal fliegen</button>`;
    q('h2').textContent=award+' für '+player+'!';
    chime(659);chime(988);
  }
  function close(){
    engine.flightFrame=null;abort.abort();root.remove();audio?.close();
    const seen=new Set();
    scene.traverse(m=>{for(const item of [m.geometry,m.material,m.material?.map])if(item&&!seen.has(item)){item.dispose();seen.add(item);}});
    document.getElementById('success').hidden=false;document.getElementById('bonus').focus();
  }
  listen(root,'click',e=>{
    if(e.target.closest('.exit'))close();
    else if(e.target.closest('.go'))play();
    else if(e.target.closest('.pause'))pause();
  });
  listen(window,'keydown',e=>{
    if(e.code==='Escape'){state==='play'?pause():close();return;}
    if(['ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();keys.add(e.code);
    }
  });
  listen(window,'keyup',e=>keys.delete(e.code));
  listen(window,'blur',pause);
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  listen(root,'pointerdown',e=>{
    if(state==='play'&&!e.target.closest('button')){root.setPointerCapture(e.pointerId);touch=e.clientX<innerWidth/2?-1:1;}
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(root,event,()=>touch=0);
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  function move(dt){
    const steer=touch||down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
    speed+=(190+90*down('ArrowUp','KeyW')-75*down('ArrowDown','KeyS')-speed)*(1-Math.exp(-dt*4));
    vx+=(steer*510-vx)*(1-Math.exp(-dt*7));
    const before=x,prev=n;
    x=clamp(x+vx*dt,-2000,2100);n+=speed*dt;clock+=dt;
    const gate=gates[next];
    if(gate&&n>=gate[1]){
      const error=Math.abs(before+(x-before)*(gate[1]-prev)/(n-prev)+2692227-gate[0]);
      const hit=error<=215,earned=hit?Math.round(50+50*(1-error/215)):0;
      if(hit){hits++;points+=earned;burst=clock;chime(523+hits*44);}
      q('.pop').hidden=false;q('.pop').textContent=hit?(error<50?'Volltreffer!  ':'')+'+'+earned:'Weiter geht’s!';
      rings[next++].visible=false;updateHud();
    }
    if(next&&n-gates[next-1][1]>255)q('.pop').hidden=true;
    if(n>=end+280)finish();
  }
  function frame(now){
    const dt=clamp((now-last)/1000,0,.1);last=now;
    if(state==='play')move(dt);
    const aspect=innerWidth/innerHeight;
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
    const y=altitude(n),z=start-n;
    plane.position.set(x,y,z);plane.rotation.set(.018,-vx*.00051,-vx*.0011,'YXZ');
    for(const {line,side,samples} of trails){
      if(state==='play'){
        samples.unshift(plane.localToWorld(new T.Vector3(104*side,10,9)));
        if(samples.length>26)samples.pop();
      }
      const a=line.geometry.attributes.position;
      samples.forEach((v,i)=>a.setXYZ(i,v.x,v.y,v.z));
      line.geometry.setDrawRange(0,samples.length);a.needsUpdate=true;
    }
    scene.fog.far=Math.min(3800,1235210-n+490);
    scene.fog.near=Math.min(840,scene.fog.far*.52);
    rings.forEach((ring,i)=>ring.visible=i>=next&&i<=next+2&&ring.position.z>z-2700);
    camera.position.set(x,y+480,z+625);camera.lookAt(x,y-100,z-735);
    sky.position.copy(camera.position);
    const target=q('.target');target.hidden=state!=='play'||!gates[next];
    if(gates[next]){
      const ring=rings[next];gem.position.copy(ring.position);gem.rotation.y=now*.003;
      ring.rotation.z=now*.00035;
      const dx=ring.position.x-x;
      target.textContent=(Math.abs(dx)<80?'◆':dx<0?'←':'→')+'  '+Math.ceil(gates[next][1]-n)+' m';
      target.style.left=clamp(50+dx/((gates[next][1]-n+655)*aspect)*83,12,88)+'%';
      target.classList.toggle('lined',Math.abs(dx)<215);
    }else gem.visible=false;
    const age=clock-burst;
    sparks.forEach((m,i)=>{
      m.visible=age<1.05;
      if(m.visible){
        const a=i*2.4,r=40+age*(135+i*3);
        m.position.set(x+r*Math.cos(a),y+r*Math.sin(a)-age*age*115,z+age*250);
        m.rotation.set(age*5,i,age*8);
      }
    });
    q('.track i').style.width=clamp((n-start)/(end-start)*100,0,100)+'%';
    engine.renderer.render(scene,camera);
  }
  reset();q('.pause').hidden=true;q('footer').hidden=true;
  document.getElementById('success').hidden=true;document.getElementById('blackout').classList.remove('black');
  engine.flightFrame=frame;q('.go').focus();
}
