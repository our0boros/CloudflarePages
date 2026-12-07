import {faces,grids,makePuzzle} from './surface.mjs';
const $=id=>document.getElementById(id);
const cube=$('cube'),faceSelect=$('face'),status=$('status'),count=$('count'),bar=$('progress');
const works=[...document.querySelectorAll('#works li')];
const turns=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
const views=[ [0,0],[0,-90],[0,180],[0,90],[-90,0],[90,0] ];
const copies=new Map();let puzzle,values,selected=null,position=null,done=0,rx=-17,ry=-27,drag=null,bank=0;
const art=new Image(),terrain=$('terrain'),ctx=terrain.getContext('2d');
const coarse=document.createElement('canvas'),rough=coarse.getContext('2d');
const title=document.querySelector('.plate-title');let frame=0;
// Survey the portico first, then uncover the courtyard and dome in strips.
const tiles=Array.from({length:192},(_,i)=>({x:i%16,y:Math.floor(i/16)}))
  .sort((a,b)=>rank(a)-rank(b));
function rank({x,y}){return Math.abs(x-10)*.6+Math.abs(y-6)*1.1+((x*13+y*23)%11)*.4;}
const dots=document.createElement('canvas');dots.width=dots.height=6;
const stamp=dots.getContext('2d');if(stamp){stamp.fillStyle='rgba(21,33,40,.25)';stamp.fillRect(1,1,1.3,1.3);}
const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});};
function draw(){
  if(!art.naturalWidth||!ctx||!rough)return;
  const W=terrain.clientWidth,H=terrain.clientHeight;if(!W||!H)return;
  const dpr=Math.min(devicePixelRatio||1,1.35),w=Math.ceil(W*dpr),h=Math.ceil(H*dpr);
  if(terrain.width!==w||terrain.height!==h){terrain.width=w;terrain.height=h;}
  ctx.setTransform(w/W,0,0,h/H,0,0);
  const p=done/puzzle.order.length, rise=22*(1-p), scale=Math.max(W/art.width,(H+22)/art.height),sw=W/scale,sh=H/scale;
  const sx=(art.width-sw)*.66,sy=Math.max(0,(art.height-sh)*.55-rise/scale*.4);
  ctx.imageSmoothingEnabled=true;
  if(p>=1){ctx.drawImage(art,sx,sy,sw,sh,0,0,W,H);return;}
  const px=10-6*p;coarse.width=Math.ceil(W/px);coarse.height=Math.ceil(H/px);
  rough.drawImage(art,sx,sy,sw,sh,0,0,coarse.width,coarse.height);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(coarse,0,0,W,H);ctx.fillStyle='rgba(233,231,212,.18)';ctx.fillRect(0,0,W,H);
  ctx.fillStyle=ctx.createPattern(dots,'repeat');ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();for(const {x,y} of tiles.slice(0,24+Math.ceil(168*p))){
    ctx.rect(Math.floor(x*W/16),Math.floor(y*H/12),Math.ceil(W/16)+1,Math.ceil(H/12)+1);
  }ctx.clip();ctx.imageSmoothingEnabled=true;ctx.drawImage(art,sx,sy,sw,sh,0,0,W,H);ctx.restore();
}
art.onload=schedule;art.src='/assets/atlas/pantheon.webp';new ResizeObserver(schedule).observe(terrain);
function rotate(){cube.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;}
function orient(f){[rx,ry]=views[f]||[-17,-27];faceSelect.value=String(f);$('table').classList.toggle('face-view',f>=0);rotate();}
function paint(id){for(const node of copies.get(id)){
  const value=values[id];node.textContent=value||'';node.className='cell'+(!value?' blank':puzzle.given[id]?'':' entry')+(id===selected?' selected':'');
}}
function select(f,i,focus=true){const old=selected;selected=grids[f][i];position={f,i};if(old!==null)paint(old);paint(selected);
  const shared=copies.get(selected).length;
  status.textContent=`${faces[f]} · row ${1+Math.floor(i/9)}, col ${1+i%9} · ${values[selected]?`${puzzle.given[selected]?'clue':'restored'} ${values[selected]}`:'enter 1–9'}${shared>1?` · shared by ${shared} faces`:''}`;
  if(focus)cube.focus({preventScroll:true});
}
function progress(){const n=puzzle.order.length,p=done/n;bar.max=n;bar.value=done;count.textContent=`${String(done).padStart(3,'0')} / ${n}`;
  $('plateState').textContent=done===n?'RESTORED':done?`SURVEY / ${Math.round(p*100)}%`:'UNSURVEYED';
  title.style.opacity=String(1-.8*p);
  const k=works.findLastIndex(w=>done>0 && (w===works[0] || p*100>=Number(w.dataset.find)));
  $('find').hidden=k<0;
  if(k>=0){const item=works[k];$('findLink').textContent=item.querySelector('h3').textContent+' ↗';$('findLink').href=item.querySelector('a').href;
    $('findSerial').textContent=`FIND 0${k+1} / ${item.querySelector('small').textContent.split(' / ')[0]}`;}
  if(done===n)status.textContent='Survey complete. All six faces agree.';
  schedule();
}
function input(n){if(selected===null){status.textContent='Pick an empty square on the cube first.';return;}
  if(values[selected]){status.textContent='This square is already set. Pick an empty square.';return;}
  if(n!==puzzle.answer[selected]){status.textContent=`${n} does not fit here. Check the row, column and box on each adjoining face.`;return;}
  values[selected]=n;done++;paint(selected);status.textContent=`${n} confirmed${copies.get(selected).length>1?' across the shared edge or corner':''}. Pick the next square.`;progress();}
function assist(n){if(done===puzzle.order.length)return;for(const id of puzzle.order){if(values[id])continue;values[id]=puzzle.answer[id];paint(id);done++;if(--n===0)break;}
  status.textContent='Survey advance · forced cells restored.';progress();}
function reset(){puzzle=makePuzzle();values=puzzle.given.slice();selected=null;position=null;done=0;bank=0;
  for(const id of copies.keys())paint(id);orient(-1);progress();status.textContent='Pick a blank square. Each row, column and 3×3 box uses 1–9.';}
for(let f=0;f<6;f++){
  const side=document.createElement('div');side.className='face';side.style.setProperty('--turn',turns[f]);side.style.setProperty('--stone',['#f2ecda','#cbd2c8','#f1e4d3','#e5dbc9','#fff6e3','#c8c8bc'][f]);
  grids[f].forEach((id,i)=>{const s=document.createElement('span');s.dataset.f=f;s.dataset.i=i;s.dataset.id=id;side.append(s);if(!copies.has(id))copies.set(id,[]);copies.get(id).push(s);});cube.append(side);faceSelect.add(new Option(faces[f],f));}
cube.tabIndex=0;cube.setAttribute('role','group');cube.setAttribute('aria-label','Sudoku cube. Use arrow keys to select a square, type a digit. Use the view menu to change face.');cube.setAttribute('aria-describedby','status');
for(let n=1;n<=9;n++){const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>input(n);$('keys').append(b);}
cube.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;const cell=e.target.closest('.cell');if(!cell)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx,ry,moved:false,cell};cube.setPointerCapture(e.pointerId);});
cube.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved && Math.hypot(dx,dy)<5)return;drag.moved=true;cube.classList.add('dragging');$('table').classList.remove('face-view');rx=Math.max(-90,Math.min(90,drag.rx-dy*.48));ry=drag.ry+dx*.48;faceSelect.value='-2';rotate();});
cube.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved)select(+drag.cell.dataset.f,+drag.cell.dataset.i);drag=null;cube.classList.remove('dragging');});
cube.addEventListener('lostpointercapture',()=>{drag=null;cube.classList.remove('dragging');});
faceSelect.add(new Option('Free rotation',-2));faceSelect.lastElementChild.disabled=true;
faceSelect.onchange=()=>{const f=Number(faceSelect.value);orient(f);if(f>=0)select(f,grids[f].findIndex(id=>!values[id])<0?0:grids[f].findIndex(id=>!values[id]));};
cube.onkeydown=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^[1-9]$/.test(e.key)){input(+e.key);e.preventDefault();return;}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();
  const {f,i}=position||{f:0,i:40};orient(f);select(f,Math.max(0,Math.min(8,Math.floor(i/9)+d[1]))*9+Math.max(0,Math.min(8,i%9+d[0])));};
$('refresh').onclick=reset;$('advance').onclick=()=>assist(12);
const stage=document.querySelector('.stage');
// Let the browser scroll normally: one downward wheel gesture also advances the survey.
stage.addEventListener('wheel',e=>{if(e.ctrlKey||e.deltaY<=0||e.target.closest('#cube,button,select,a')||Math.abs(e.deltaX)>e.deltaY)return;
  bank+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);const n=Math.floor(bank/7);if(n){bank%=7;assist(n);}
},{passive:true});
reset();
