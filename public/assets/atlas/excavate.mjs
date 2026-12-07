import {faces,grids,makePuzzle} from './surface.mjs';
const $=id=>document.getElementById(id),cube=$('cube'),faceSelect=$('face'),status=$('status'),bar=$('progress');
const works=[...document.querySelectorAll('#works li')], mist=document.querySelector('.mist'), buildings=[];
const turns=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
const views=[[0,0],[0,-90],[0,180],[0,90],[-90,0],[90,0]];
// Match the city's orthographic basis: horizontal scale 30, depth scale 18.7.
const elevation=-Math.asin(18.7/30)*180/Math.PI, planView=[elevation,-45];
const stone=['#f0f0f0','#d3d3d3','#e6e6e6','#dadada','#ffffff','#cacaca'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), surfaces=[], copies=new Map(), auto=[];
let puzzle,values,selected=null,position=null,done=0,rx=elevation,ry=-45,drag=null,bank=0,motion=null,turnFrame=0,enterMotion=null;
let wantsSpin=!reduced.matches,visible=true,hovering=false,keyEdit=false,latestFind=-2;

// A fixed aerial camera: the opaque faces and shadows of each 3D building were baked once.
async function loadCity(){
  const res=await fetch('/assets/atlas/city/map.json');if(!res.ok)throw Error('Missing city manifest');
  for(const {n,x,y,w,h} of await res.json()){
    const img=new Image();img.alt='';img.draggable=false;img.className='building';img.style.cssText=`left:${x/16}%;top:${y/8.6}%;width:${w/16}%;height:${h/8.6}%`;
    img.src=`/assets/atlas/city/${n}.webp`;$('terrain').append(img);buildings[n]=img;
  }
  revealCity();
}
function revealCity(){const p=done/puzzle.order.length;
  mist.style.opacity=String(.29*(1-p));
  $('impression').style.strokeDashoffset=String(1-p);
  $('section-mark').style.transform=`translateY(${(p-.5)*36}px)`;
  $('edition').textContent=done===puzzle.order.length?'III / MARBLE':done?'II / IMPRESSION':'I / GRAPHITE';
  buildings.forEach((img,i)=>{const a=Math.max(0,Math.min(1,p*buildings.length-i));
    if(img.dataset.level===String(a))return;img.dataset.level=a;img.style.opacity=a;});
}

const pose=(x,y)=>`rotateX(${x}deg) rotateY(${y}deg)`;
function rotate(){cube.style.transform=pose(rx,ry);}
function stopSpin(){if(enterMotion){const t=enterMotion.effect.getComputedTiming().progress??0;rx+=(elevation-rx)*t;enterMotion.cancel();enterMotion=null;rotate();}if(!motion)return;ry=(ry+(Number(motion.currentTime)||0)*360/90000)%360;motion.cancel();motion=null;rotate();}
function spinning(){if(!wantsSpin||document.hidden||!visible||hovering||drag||keyEdit){stopSpin();return;}
  if(enterMotion)return;
  if($('table').classList.contains('face-view')){$('table').classList.remove('face-view');faceSelect.value='-2';}
  if(Math.abs(rx-elevation)>.1){enterMotion=cube.animate([{transform:pose(rx,ry)},{transform:pose(elevation,ry)}],{duration:420,easing:'ease-out'});enterMotion.onfinish=()=>{enterMotion=null;rx=elevation;rotate();spinning();};return;}
  if(!motion)motion=cube.animate([{transform:pose(rx,ry)},{transform:pose(rx,ry+360)}],{duration:90000,iterations:Infinity,easing:'linear'});
}
function setSpin(b){wantsSpin=b;$('spin').setAttribute('aria-pressed',String(b));spinning();}
function orient(f){stopSpin();[rx,ry]=views[f]||planView;faceSelect.value=String(f);$('table').classList.toggle('face-view',f>=0);for(const face of cube.children)face.classList.toggle('front-sheet',Number(face.dataset.f)===f);rotate();}

// Six cached face textures. One shared cell changes at most three small rectangles.
const cell=52;
function paint(id){for(const [f,i] of copies.get(id)){
  const c=surfaces[f],col=i%9,row=Math.floor(i/9),x=col*cell,y=row*cell,v=values[id],on=id===selected;
  c.fillStyle=on?'#2938cf':stone[f];c.fillRect(x,y,cell,cell);
  c.fillStyle='#adadad';c.fillRect(x+cell-1,y,1,cell);c.fillRect(x,y+cell-1,cell,1);
  c.fillStyle='#686868';if(col%3===2)c.fillRect(x+cell-3,y,3,cell);if(row%3===2)c.fillRect(x,y+cell-3,cell,3);
  c.fillStyle=on?'white':v?(puzzle.given[id]?'#202025':'#2534a0'):'#838388';if(v)c.fillText(v,x+cell/2,y+cell/2+1);else c.fillRect(x+cell/2-2,y+cell/2-2,4,4);
}}
function select(f,i,focus=true){stopSpin();const old=selected;selected=grids[f][i];position={f,i};if(old!==null)paint(old);paint(selected);
  const shared=copies.get(selected).length;
  status.textContent=`${faces[f]} · row ${1+Math.floor(i/9)}, col ${1+i%9} · ${values[selected]?`${puzzle.given[selected]?'clue':'restored'} ${values[selected]}`:'enter 1–9'}${shared>1?` · shared by ${shared} faces`:''}`;if(focus)cube.focus({preventScroll:true});
}
function progress(){const n=puzzle.order.length,p=done/n;bar.max=n;bar.value=done;$('count').textContent=`${String(done).padStart(3,'0')} / ${n}`;
  $('plateState').textContent=`${String(Math.round(p*100)).padStart(2,'0')}% REGISTERED`;
  $('rewind').disabled=!auto.length;$('advance').disabled=done===n;
  const k=works.findLastIndex((w,i)=>done>0 && (!i||100*p>=Number(w.dataset.find)));
  if(k!==latestFind){latestFind=k;$('find').hidden=k<0;if(k>=0){const item=works[k];$('findLink').textContent=item.querySelector('h3').textContent+' ↗';$('findLink').href=item.querySelector('a').href;$('findSerial').textContent=`FIND 0${k+1} / ${item.querySelector('small').textContent.split(' / ')[0]}`;}}
  if(done===n)status.textContent='City restored. All six faces agree.';revealCity();
}
function input(n){if(selected===null){status.textContent='Pick an empty square on the cube first.';return;}
  if(values[selected]){status.textContent='Already set. Pick an empty square.';return;}
  if(n!==puzzle.answer[selected]){status.textContent=`${n} does not fit here. Check the neighbouring rows, columns and boxes.`;return;}
  values[selected]=n;done++;paint(selected);status.textContent=`${n} confirmed. Pick the next square.`;progress();}
function assist(n){if(n<0){if(!auto.length)return;while(n++<0&&auto.length){const id=auto.pop();values[id]=0;done--;paint(id);}status.textContent='Survey rewound. Your own entries are kept.';}
  else{if(done===puzzle.order.length)return;for(const id of puzzle.order){if(values[id])continue;values[id]=puzzle.answer[id];auto.push(id);done++;paint(id);if(--n===0)break;}status.textContent='Survey advanced · forced digits restored.';}progress();}
function reset(){puzzle=makePuzzle();values=puzzle.given.slice();selected=null;position=null;done=0;bank=0;auto.length=0;for(const id of copies.keys())paint(id);orient(-1);spinning();progress();status.textContent='Pick a blank square. Each row, column and 3×3 box uses 1–9.';}
for(let f=0;f<6;f++){
  const side=document.createElement('canvas');side.width=side.height=9*cell;side.className='face';side.dataset.f=f;side.style.setProperty('--turn',turns[f]);side.setAttribute('aria-hidden','true');cube.append(side);
  const c=side.getContext('2d',{alpha:false});c.font='bold 34px monospace';c.textAlign='center';c.textBaseline='middle';surfaces.push(c);
  grids[f].forEach((id,i)=>{if(!copies.has(id))copies.set(id,[]);copies.get(id).push([f,i]);});faceSelect.add(new Option(faces[f],f));}
cube.tabIndex=0;cube.setAttribute('role','group');cube.setAttribute('aria-label','Sudoku cube. Use arrow keys to select a square and type a digit. Use View to change face.');cube.setAttribute('aria-describedby','status');
for(let n=1;n<=9;n++){const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>input(n);$('keys').append(b);}
cube.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;spinning();}});
cube.addEventListener('pointerleave',()=>{hovering=false;keyEdit=false;spinning();});
document.addEventListener('pointermove',e=>{if(keyEdit&&e.pointerType==='mouse'&&!cube.contains(e.target)){keyEdit=false;spinning();}},{passive:true});
cube.onfocus=()=>{keyEdit=cube.matches(':focus-visible');stopSpin();};cube.onblur=()=>{keyEdit=false;spinning();};
cube.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||!e.target.matches('.face'))return;
  const face=e.target,idx=v=>Math.max(0,Math.min(8,Math.floor(v*9/face.clientWidth)));
  stopSpin();drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx,ry,moved:false,f:+face.dataset.f,i:9*idx(e.offsetY)+idx(e.offsetX)};cube.setPointerCapture(e.pointerId);});
cube.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved && Math.hypot(dx,dy)<5)return;if(!drag.moved){drag.moved=true;cube.classList.add('dragging');$('table').classList.remove('face-view');faceSelect.value='-2';}
  rx=Math.max(-90,Math.min(90,drag.rx-dy*.48));ry=drag.ry+dx*.48;if(!turnFrame)turnFrame=requestAnimationFrame(()=>{turnFrame=0;rotate();});});
cube.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved)select(drag.f,drag.i);drag=null;cube.classList.remove('dragging');});
cube.addEventListener('lostpointercapture',()=>{drag=null;cube.classList.remove('dragging');spinning();});
faceSelect.add(new Option('Free rotation',-2));faceSelect.lastElementChild.disabled=true;
faceSelect.onchange=()=>{const f=Number(faceSelect.value);orient(f);if(f>=0){select(f,Math.max(0,grids[f].findIndex(id=>!values[id])));keyEdit=true;}else spinning();};
cube.onkeydown=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^[1-9]$/.test(e.key)){keyEdit=true;stopSpin();input(+e.key);e.preventDefault();return;}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();keyEdit=true;stopSpin();
  const {f,i}=position||{f:0,i:40};orient(f);select(f,Math.max(0,Math.min(8,Math.floor(i/9)+d[1]))*9+Math.max(0,Math.min(8,i%9+d[0])));};
$('refresh').onclick=reset;$('advance').onclick=()=>assist(8);$('rewind').onclick=()=>assist(-8);
$('spin').onclick=()=>setSpin(!wantsSpin);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;spinning();}).observe(cube);document.addEventListener('visibilitychange',spinning);reduced.addEventListener('change',()=>setSpin(!reduced.matches));
document.querySelector('.stage').addEventListener('wheel',e=>{if(e.ctrlKey||e.target.closest('#cube,button,select,a')||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);if(Math.sign(dy)!==Math.sign(bank))bank=0;
  bank+=dy;const n=Math.trunc(bank/14);if(n){bank%=14;assist(n);}
},{passive:true});
reset();setSpin(wantsSpin);loadCity().catch(()=>{$('plateState').textContent='MAP OFFLINE';});
