import {faces,grids,makePuzzle} from './surface.mjs';
const $=id=>document.getElementById(id),cube=$('cube'),faceSelect=$('face'),status=$('status'),bar=$('progress'),slider=$('surveySlider');
const works=[...document.querySelectorAll('#works li')], mist=document.querySelector('.mist'), buildings=[];
const turns=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
const views=[[0,0],[0,-90],[0,180],[0,90],[-90,0],[90,0]];
// Match the city's orthographic basis: horizontal scale 30, depth scale 18.7.
const elevation=-Math.asin(18.7/30)*180/Math.PI, planView=[elevation,-45];
const stone=['#f0f0f0','#d3d3d3','#e6e6e6','#dadada','#ffffff','#cacaca'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), surfaces=[], copies=new Map(), auto=[];
let seed,puzzle,values,selected=null,position=null,done=0,drag=null,bank=0,motion=null,turnFrame=0;
let orientation=new DOMMatrix(),axisX=0,axisY=1;
let wantsSpin=!reduced.matches,visible=true,hovering=false,keyEdit=false,latestFind=-2;

// A fixed aerial camera: the opaque faces and shadows of each 3D building were baked once.
async function loadCity(){
  const res=await fetch('/assets/atlas/city/map.json');if(!res.ok)throw Error('Missing city manifest');
  parcels=await res.json();for(const {n,x,y,w,h,depth} of parcels){
    const img=new Image();img.alt='';img.draggable=false;img.className='building';img.style.cssText=`left:${x/16}%;top:${y/8.6}%;width:${w/16}%;height:${h/8.6}%`;
    img.src=`/assets/atlas/city/${n}.webp`;img.classList.toggle('near',depth>=4.8);$('terrain').append(img);buildings[n]=img;
  }
  registerSites();progress();
}
let parcels=[],sequence=[],pins=[];
const slugs=['STOA','PERISTYLE','WORKSHOP','LIBRARY','OCULUS'];
function registerSites(){
  if(!parcels.length)return;
  const map=$('annotations');map.replaceChildren();pins=[];sequence=Array.from({length:parcels.length},(_,i)=>i);
  const slots=[[.25,.47],[.72,.29],[.29,.70],[.77,.62],[.47,.20]], occupied=new Set();let roll=seed;
  for(const [i,[tx,ty]] of slots.entries()){
    const candidates=parcels.filter(d=>!occupied.has(d.n)&&d.n!==1&&d.n!==2).sort((a,b)=>Math.hypot(a.pin[0]/1600-tx,a.pin[1]/860-ty)-Math.hypot(b.pin[0]/1600-tx,b.pin[1]/860-ty));roll=(Math.imul(1664525,roll)+1013904223)>>>0;
    const site=candidates[Math.floor(roll/4294967296*4)];occupied.add(site.n);const onset=Math.floor((i?Number(works[i].dataset.find)/100:0)*sequence.length),old=sequence.indexOf(site.n);[sequence[onset],sequence[old]]=[sequence[old],sequence[onset]];
    const a=document.createElement('a');a.className='pin';a.href=works[i].querySelector('a').href;a.innerHTML=`<small>0${i+1} / ${slugs[i]}</small><b></b>`;a.lastChild.textContent=works[i].querySelector('h3').textContent+' ↗';map.append(a);
    const svg=$('leaders'),ns=svg.namespaceURI;let g=svg.children[i];if(!g){g=document.createElementNS(ns,'g');for(const tag of ['polyline','circle'])g.append(document.createElementNS(ns,tag));svg.append(g);}pins.push({site,a,g});
  }layoutPins();
}
function layoutPins(){
  if(!pins.length)return;const world=$('table').getBoundingClientRect(),r=$('terrain').getBoundingClientRect(),w=world.width,h=world.height,compact=w<=740;
  const slots=[[.03,.49],[.78,.24],[.145,.84],[.77,.55],[.49,.08]];
  pins.forEach(({site,a,g},i)=>{const shown=i<=latestFind&&(!compact||latestFind===i);a.hidden=!shown;g.style.display=shown?'':'none';if(!shown)return;
    const [sx,sy]=site.pin;const x=r.left-world.left+r.width*sx/1600,y=r.top-world.top+r.height*sy/860;
    const left=compact?12:Math.min(w-12-a.offsetWidth,slots[i][0]*w),top=compact?h-a.offsetHeight-9:slots[i][1]*h;const endX=x<left?left:left+a.offsetWidth,endY=top+a.offsetHeight*.52;
    a.style.left=left+'px';a.style.top=top+'px';g.firstChild.setAttribute('points',`${x},${y} ${endX+(x<left?-15:15)},${endY} ${endX},${endY}`);g.lastChild.setAttribute('cx',x);g.lastChild.setAttribute('cy',y);g.lastChild.setAttribute('r','3');});
}
new ResizeObserver(layoutPins).observe($('table'));
function revealCity(){const p=done/puzzle.order.length;
  mist.style.opacity=String(.29*(1-p));
  $('impression').style.strokeDashoffset=String(1-p);
  $('section-mark').style.transform=`translateY(${(p-.5)*36}px)`;
  $('edition').textContent=done===puzzle.order.length?'III / MARBLE':done?'II / IMPRESSION':'I / GRAPHITE';
  sequence.forEach((n,i)=>{const img=buildings[n],a=Math.max(0,Math.min(1,p*buildings.length-i));
    if(img.dataset.level===String(a))return;img.dataset.level=a;img.style.opacity=a;});
}

function rotate(){cube.style.transform=orientation.toString();}
const spinPeriod=90000;
function stopSpin(){
  if(!motion)return;
  orientation=new DOMMatrix(getComputedStyle(cube).transform);
  motion.cancel();motion=null;rotate();
}
function spinning(){if(!wantsSpin||document.hidden||!visible||hovering||drag||keyEdit){stopSpin();return;}
  if($('table').classList.contains('face-view')){$('table').classList.remove('face-view');faceSelect.value='-2';}
  if(!motion){
    // The leftmost rotation uses the screen axes, even when the cube is tilted.
    const frames=[0,360].map(angle=>({transform:`rotate3d(${axisX},${axisY},0,${angle}deg) ${orientation}`}));
    motion=cube.animate(frames,{duration:spinPeriod,iterations:Infinity,easing:'linear'});
  }
}
function setSpin(b){wantsSpin=b;$('spin').setAttribute('aria-pressed',String(b));spinning();}
function orient(f){stopSpin();const [pitch,yaw]=views[f]||planView;
  orientation=new DOMMatrix().rotateAxisAngle(1,0,0,pitch).rotateAxisAngle(0,1,0,yaw);axisX=0;axisY=1;
  faceSelect.value=String(f);$('table').classList.toggle('face-view',f>=0);for(const face of cube.children)face.classList.toggle('front-sheet',Number(face.dataset.f)===f);rotate();}

// Six cached face textures. One shared cell changes at most three small rectangles.
const cell=52;
const selectedDigit=()=>values[selected]||0;
function paint(id){for(const [f,i] of copies.get(id)){
  const c=surfaces[f],col=i%9,row=Math.floor(i/9),x=col*cell,y=row*cell,v=values[id],on=id===selected;
  c.fillStyle=on?'#2938cf':v&&v===selectedDigit()?'#c6ddf8':stone[f];c.fillRect(x,y,cell,cell);
  c.fillStyle='#adadad';c.fillRect(x+cell-1,y,1,cell);c.fillRect(x,y+cell-1,cell,1);
  c.fillStyle='#686868';if(col%3===2)c.fillRect(x+cell-3,y,3,cell);if(row%3===2)c.fillRect(x,y+cell-3,cell,3);
  c.fillStyle=on?'white':v?(puzzle.given[id]?'#202025':'#2534a0'):'#838388';if(v)c.fillText(v,x+cell/2,y+cell/2+1);else c.fillRect(x+cell/2-2,y+cell/2-2,4,4);
}}
function refreshMatches(previousDigit){
  const digit=selectedDigit();
  if(previousDigit===digit)return;
  for(const id of copies.keys()){
    const value=values[id];
    if(value&&(value===previousDigit||value===digit))paint(id);
  }
}
function select(f,i,focus=true){stopSpin();const old=selected,previousDigit=selectedDigit();selected=grids[f][i];position={f,i};if(old!==null)paint(old);paint(selected);refreshMatches(previousDigit);
  const shared=copies.get(selected).length;
  status.textContent=`${faces[f]} · row ${1+Math.floor(i/9)}, col ${1+i%9} · ${values[selected]?`${puzzle.given[selected]?'clue':'restored'} ${values[selected]}`:'enter 1–9'}${shared>1?` · shared by ${shared} faces`:''}`;if(focus)cube.focus({preventScroll:true});
}
function progress(){const n=puzzle.order.length,p=done/n;bar.max=n;bar.value=done;$('count').textContent=`${String(done).padStart(3,'0')} / ${n}`;
  slider.min=done-auto.length;slider.max=n;slider.value=done;slider.disabled=Number(slider.min)===n;
  slider.setAttribute('aria-valuetext',`${done} of ${n} cells restored`);
  cube.classList.toggle('solved',done===n);
  $('plateState').textContent=`${String(Math.round(p*100)).padStart(2,'0')}% REGISTERED`;
  $('rewind').disabled=!auto.length;$('advance').disabled=done===n;
  const k=works.findLastIndex((w,i)=>done>0 && (!i||100*p>=Number(w.dataset.find)));
  if(k!==latestFind){latestFind=k;layoutPins();}
  if(done===n)status.textContent='City restored. All six faces agree.';revealCity();
}
function input(n){if(selected===null){status.textContent='Pick an empty square on the cube first.';return;}
  if(values[selected]){status.textContent='Already set. Pick an empty square.';return;}
  if(n!==puzzle.answer[selected]){status.textContent=`${n} does not fit here. Check the neighbouring rows, columns and boxes.`;return;}
  values[selected]=n;done++;paint(selected);refreshMatches(0);status.textContent=`${n} confirmed. Pick the next square.`;progress();}
function assist(n){const previousDigit=selectedDigit();if(n<0){if(!auto.length)return;while(n++<0&&auto.length){const id=auto.pop();values[id]=0;done--;paint(id);}status.textContent='Survey rewound. Your own entries are kept.';}
  else{if(done===puzzle.order.length)return;for(const id of puzzle.order){if(values[id])continue;values[id]=puzzle.answer[id];auto.push(id);done++;paint(id);if(--n===0)break;}status.textContent='Survey advanced · forced digits restored.';}refreshMatches(previousDigit);progress();}
const saveKey='forma-urbis:districts-v1';
function saved(){try{return JSON.parse(sessionStorage.getItem(saveKey));}catch{return null;}}
function store(){try{sessionStorage.setItem(saveKey,JSON.stringify({seed,manual:puzzle.order.filter(id=>values[id]&&!auto.includes(id)),auto,spin:wantsSpin}));}catch{}}
function reset(snapshot){const ok=Number.isInteger(snapshot?.seed);seed=ok?snapshot.seed:Math.floor(Math.random()*4294967296);puzzle=makePuzzle(seed);values=puzzle.given.slice();selected=null;position=null;done=0;bank=0;auto.length=0;
  if(ok){for(const [list,assisted] of [[snapshot.manual,false],[snapshot.auto,true]])if(Array.isArray(list))for(const id of list){if(!puzzle.order.includes(id)||values[id])continue;values[id]=puzzle.answer[id];done++;if(assisted)auto.push(id);}if(typeof snapshot.spin==='boolean')wantsSpin=snapshot.spin;}
  registerSites();for(const id of copies.keys())paint(id);orient(-1);spinning();progress();status.textContent=ok&&done?'Survey resumed. Scroll to continue, or rewind automatic entries.':'Pick a blank square. Each row, column and 3×3 box uses 1–9.';}
for(let f=0;f<6;f++){
  const side=document.createElement('canvas');side.width=side.height=9*cell;side.className='face';side.dataset.f=f;side.style.setProperty('--turn',turns[f]);side.setAttribute('aria-hidden','true');cube.append(side);
  const c=side.getContext('2d',{alpha:false});c.font='bold 34px monospace';c.textAlign='center';c.textBaseline='middle';surfaces.push(c);
  grids[f].forEach((id,i)=>{if(!copies.has(id))copies.set(id,[]);copies.get(id).push([f,i]);});faceSelect.add(new Option(faces[f],f));}
cube.tabIndex=0;cube.setAttribute('role','group');cube.setAttribute('aria-label','Sudoku cube. Use arrow keys to select a square and type a digit. Use View to change face.');cube.setAttribute('aria-describedby','status');
for(let n=1;n<=9;n++){const b=document.createElement('button');b.type='button';b.textContent=n;b.style.setProperty('--hour',`${(n-1)*40}deg`);b.onclick=()=>input(n);$('keys').append(b);}
cube.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;spinning();}});
cube.addEventListener('pointerleave',()=>{hovering=false;keyEdit=false;spinning();});
document.addEventListener('pointermove',e=>{if(keyEdit&&e.pointerType==='mouse'&&!cube.contains(e.target)){keyEdit=false;spinning();}},{passive:true});
cube.onfocus=()=>{keyEdit=cube.matches(':focus-visible');stopSpin();};cube.onblur=()=>{keyEdit=false;spinning();};
cube.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||!e.target.matches('.face'))return;
  hovering=e.pointerType==='mouse';
  const face=e.target,idx=v=>Math.max(0,Math.min(8,Math.floor(v*9/face.clientWidth)));
  stopSpin();drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,f:+face.dataset.f,i:9*idx(e.offsetY)+idx(e.offsetX)};cube.setPointerCapture(e.pointerId);});
function turnTo(x,y){
  const dx=x-drag.x,dy=y-drag.y,distance=Math.hypot(dx,dy);
  if(distance<(drag.moved?1:5))return;
  if(!drag.moved){drag.moved=true;cube.classList.add('dragging');$('table').classList.remove('face-view');faceSelect.value='-2';}
  axisX=-dy/distance;axisY=dx/distance;
  orientation=new DOMMatrix().rotateAxisAngle(axisX,axisY,0,distance*.48).multiply(orientation);
  drag.x=x;drag.y=y;
  if(!turnFrame)turnFrame=requestAnimationFrame(()=>{turnFrame=0;rotate();});
}
cube.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)turnTo(e.clientX,e.clientY);});
cube.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  turnTo(e.clientX,e.clientY);
  if(drag.moved){
    hovering=false;keyEdit=false;
  }else select(drag.f,drag.i);
  drag=null;cube.classList.remove('dragging');spinning();
});
cube.addEventListener('lostpointercapture',()=>{drag=null;cube.classList.remove('dragging');spinning();});
faceSelect.add(new Option('Free rotation',-2));faceSelect.lastElementChild.disabled=true;
faceSelect.onchange=()=>{const f=Number(faceSelect.value);orient(f);if(f>=0){select(f,Math.max(0,grids[f].findIndex(id=>!values[id])));keyEdit=true;}else spinning();};
cube.onkeydown=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^[1-9]$/.test(e.key)){keyEdit=true;stopSpin();input(+e.key);e.preventDefault();return;}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();keyEdit=true;stopSpin();
  const {f,i}=position||{f:0,i:40};orient(f);select(f,Math.max(0,Math.min(8,Math.floor(i/9)+d[1]))*9+Math.max(0,Math.min(8,i%9+d[0])));};
$('refresh').onclick=reset;$('advance').onclick=()=>assist(8);$('rewind').onclick=()=>assist(-8);
slider.oninput=()=>{const delta=slider.valueAsNumber-done;if(delta)assist(delta);};
$('spin').onclick=()=>setSpin(!wantsSpin);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;spinning();}).observe(cube);document.addEventListener('visibilitychange',spinning);reduced.addEventListener('change',()=>setSpin(!reduced.matches));
document.querySelector('.stage').addEventListener('wheel',e=>{if(e.ctrlKey||e.target.closest('#cube,button,input,select,a')||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);if(Math.sign(dy)!==Math.sign(bank))bank=0;
  if(!dy||(dy>0?done===puzzle.order.length:!auto.length))return;e.preventDefault();
  bank+=dy;const n=Math.trunc(bank/14);if(n){bank%=14;assist(n);}
},{passive:false});
addEventListener('pagehide',store);addEventListener('pageshow',e=>{if(e.persisted){const s=saved();if(s)reset(s);hovering=cube.matches(':hover');bank=0;setSpin(wantsSpin);}});
reset(saved());setSpin(wantsSpin);loadCity().catch(()=>{$('plateState').textContent='MAP OFFLINE';});
