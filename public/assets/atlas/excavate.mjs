import {faces,grids,makePuzzle,surveyOpening} from './surface.mjs';
const $=id=>document.getElementById(id),table=$('table'),cube=$('cube'),faceSelect=$('face'),status=$('status'),bar=$('progress'),slider=$('surveySlider');
const works=[...document.querySelectorAll('#works li')], steps=[...$('surveySteps').children], buildings=[];
const impression=$('impression');
const cuts=[[$('pixelCut'),.07,.28],[$('stripeCut'),.29,.53],[$('whaleCut'),.55,.83]];
const turns=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
const views=[[0,0],[0,-90],[0,180],[0,90],[-90,0],[90,0]];
// Match the city's orthographic basis: horizontal scale 30, depth scale 18.7.
const elevation=-Math.asin(18.7/30)*180/Math.PI, planView=[elevation,-45];
const stone=['#f0f0f0','#d3d3d3','#e6e6e6','#dadada','#ffffff','#cacaca'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), surfaces=[], copies=new Map(), auto=[];
let seed,puzzle,opening,values,selected=null,hovered=null,position=null,done=0,drag=null,bank=0,holdUntil=0,motion=null,turnFrame=0;
let orientation=new DOMMatrix(),axisX=0,axisY=1;
let wantsSpin=false,visible=true,hovering=false,keyEdit=false,latestFind=-1;
let details=[],pins=[],beforeJoint=1;

// A fixed aerial camera: the opaque faces and shadows of each 3D building were baked once.
async function loadCity(){
  const res=await fetch('/assets/atlas/city/map.json');if(!res.ok)throw Error('Missing city manifest');
  const {parcels,route,joint}=await res.json();
  const points=part=>part.map(pair=>pair.join(',')).join(' ');
  const [jointX,jointY]=route[joint];
  const gapEnd=([x,y])=>{
    const dx=x-jointX,dy=y-jointY,t=18/Math.hypot(dx,dy);
    return [jointX+t*dx,jointY+t*dy];
  };
  const start=gapEnd(route[joint-1]),end=gapEnd(route[joint+1]);
  const near=$('trace-near');
  near.setAttribute('points',points([...route.slice(0,joint),start]));
  $('trace-far').setAttribute('points',points([end,...route.slice(joint+1)]));
  $('crossing').setAttribute('points',points([start,route[joint],end]));
  impression.setAttribute('points',points(route));
  beforeJoint=near.getTotalLength()/impression.getTotalLength();
  $('joint').setAttribute('cx',jointX);$('joint').setAttribute('cy',jointY);
  const guide=$('joint-guide');
  guide.setAttribute('x1',800);guide.setAttribute('y1',435);
  guide.setAttribute('x2',jointX);guide.setAttribute('y2',jointY);
  for(const {n,x,y,w,h,near} of parcels){
    const parcel=document.createElement('div');
    parcel.className=near?'building near':'building';
    parcel.setAttribute('aria-hidden','true');
    parcel.style.cssText=`left:${x/16}%;top:${y/8.6}%;width:${w/16}%;height:${h/8.6}%`;
    const sketch=new Image();sketch.alt='';sketch.draggable=false;sketch.src=`/assets/atlas/city/${n}.webp`;
    const marble=sketch.cloneNode();marble.className='marble';
    parcel.append(sketch,marble);$('terrain').append(parcel);buildings[n]=marble;
    if(n===4||n===5)marble.style.opacity=1;
  }
  details=parcels.filter(d=>d.n>=6).sort((a,b)=>a.order-b.order);
  registerSites(parcels);progress();layoutPins();
}
const siteLabels=['STOA','PERISTYLE','WORKSHOP','LIBRARY'];
function registerSites(parcels){
  const map=$('annotations'),svg=$('leaders'),ns=svg.namespaceURI;
  pins=works.map((work,i)=>{
    const site=parcels.find(parcel=>parcel.n===i);
    const a=document.createElement('a');a.className='pin';a.href=work.querySelector('a').href;
    a.innerHTML='<small></small><b></b>';
    a.firstChild.textContent=`0${i+1} / ${siteLabels[i]}`;a.lastChild.textContent=work.querySelector('h3').textContent+' ↗';map.append(a);
    const g=document.createElementNS(ns,'g');
    for(const tag of ['polyline','circle'])g.append(document.createElementNS(ns,tag));
    svg.append(g);
    return {site,a,g};
  });
}
function layoutPins(){
  if(!pins.length)return;
  const world=table.getBoundingClientRect(),r=$('terrain').getBoundingClientRect(),w=world.width,h=world.height;
  const compact=matchMedia('(max-width:740px)').matches;
  const slots=[[.03,.375],[.852,.285],[.145,.82],[.89,.62]];
  const title=table.querySelector('.cartouche');
  pins.forEach(({site,a,g},i)=>{
    const shown=i<=latestFind&&(!compact||latestFind===i);
    a.hidden=!shown;g.style.display=shown?'':'none';
    if(!shown)return;
    const [sx,sy]=site.pin;
    const x=r.left-world.left+r.width*sx/1600,y=r.top-world.top+r.height*sy/860;
    const width=a.offsetWidth,height=a.offsetHeight;
    let left=Math.min(w-12-width,slots[i][0]*w),top=slots[i][1]*h;
    if(i===0)top=Math.max(top,title.offsetTop+title.offsetHeight+8);
    if(compact){
      left=Math.max(12,Math.min(w-12-width,x-width/2));
      top=h-height-10;
    }
    a.style.left=left+'px';a.style.top=top+'px';
    if(compact){
      const endX=Math.max(left+8,Math.min(x,left+width-8));
      g.firstChild.setAttribute('points',`${x},${y} ${endX},${top}`);
    }else{
      const endX=x<left?left:left+width,endY=top+height*.52;
      g.firstChild.setAttribute('points',`${x},${y} ${endX+(x<left?-15:15)},${endY} ${endX},${endY}`);
    }
    g.lastChild.setAttribute('cx',x);g.lastChild.setAttribute('cy',y);g.lastChild.setAttribute('r','3');
  });
}
new ResizeObserver(layoutPins).observe(table);
const surveyStages=['observe','connect','use'];
function showEvidence(){
  const evidence=$('surveyEvidence');
  evidence.hidden=!opening.candidates;
  if(!opening.candidates)return;
  evidence.querySelectorAll('dd').forEach((row,i)=>{
    row.replaceChildren(...opening.candidates[i].map(digit=>{
      const item=document.createElement(digit===puzzle.answer[opening.join]?'strong':'span');
      item.textContent=digit;
      return item;
    }));
  });
}
function revealCity(p,connected){
  const step=!connected?0:latestFind<0?1:2;
  const phase=surveyStages[step];
  if(table.dataset.survey!==phase){
    table.dataset.survey=phase;
    steps.forEach((item,i)=>i===step?item.setAttribute('aria-current','step'):item.removeAttribute('aria-current'));
  }
  if(!table.classList.contains('map-offline')){
    let text='Which digit fits the shared square on both faces?';
    if(phase==='connect')text=`${values[opening.join]} fits both faces. The street connects.`;
    if(phase==='use')text='Open a marked site to explore the research.';
    if($('surveyNote').textContent!==text)$('surveyNote').textContent=text;
  }
  $('edition').textContent=p===1?'III / MARBLE':p?'II / IMPRESSION':'I / GRAPHITE';
  $('plateState').textContent=`${String(Math.floor(p*100)).padStart(2,'0')}% REGISTERED`;
  for(const [cut,start,end] of cuts){
    cut.style.setProperty('--arrival',Math.max(0,Math.min(1,(p-start)/(end-start))));
  }
  if(!buildings.length)return;
  impression.style.strokeDashoffset=String(1-(connected?p:Math.min(p,beforeJoint)));
  for(let i=0;i<works.length;i++)buildings[i].style.opacity=i<=latestFind?1:0;
  const detailProgress=p*details.length;
  details.forEach(({n},i)=>{
    const level=String(Math.max(0,Math.min(1,detailProgress-i)));
    if(buildings[n].style.opacity!==level)buildings[n].style.opacity=level;
  });
}

function rotate(){cube.style.transform=orientation.toString();}
const spinPeriod=90000;
function stopSpin(){
  if(!motion)return;
  orientation=new DOMMatrix(getComputedStyle(cube).transform);
  motion.cancel();motion=null;rotate();
}
function spinning(){if(!wantsSpin||document.hidden||!visible||hovering||drag||keyEdit||table.classList.contains('face-view')){stopSpin();return;}
  if(!motion){
    faceSelect.value='-2';
    // The leftmost rotation uses the screen axes, even when the cube is tilted.
    const frames=[0,360].map(angle=>({transform:`rotate3d(${axisX},${axisY},0,${angle}deg) ${orientation}`}));
    motion=cube.animate(frames,{duration:spinPeriod,iterations:Infinity,easing:'linear'});
  }
}
function setSpin(b){wantsSpin=b;$('spin').setAttribute('aria-pressed',String(b));spinning();}
function orient(f){stopSpin();const [pitch,yaw]=views[f]||planView;
  orientation=new DOMMatrix().rotateAxisAngle(1,0,0,pitch).rotateAxisAngle(0,1,0,yaw);axisX=0;axisY=1;
  faceSelect.value=String(f);table.classList.toggle('face-view',f>=0);for(const face of cube.children)face.classList.toggle('front-sheet',Number(face.dataset.f)===f);rotate();}

// Six cached face textures. One shared cell changes at most three small rectangles.
const cell=52;
const selectedDigit=()=>values[selected]||0;
function paint(id){for(const [f,i] of copies.get(id)){
  const c=surfaces[f],col=i%9,row=Math.floor(i/9),x=col*cell,y=row*cell,v=values[id];
  const witness=id===opening.join, on=id===selected||(witness&&v);
  c.fillStyle=on?'#2938c7':id===hovered||witness?'#e0e4ff':v&&v===selectedDigit()?'#c6ddf8':stone[f];c.fillRect(x,y,cell,cell);
  c.fillStyle='#adadad';c.fillRect(x+cell-1,y,1,cell);c.fillRect(x,y+cell-1,cell,1);
  c.fillStyle='#686868';if(col%3===2)c.fillRect(x+cell-3,y,3,cell);if(row%3===2)c.fillRect(x,y+cell-3,cell,3);
  c.fillStyle=on?'white':v?(puzzle.given[id]?'#202025':'#2534a0'):witness?'#2938c7':'#838388';
  if(v)c.fillText(v,x+cell/2,y+cell/2+1);
  else if(witness){c.lineWidth=4;c.strokeStyle='#2938c7';c.strokeRect(x+6,y+6,cell-12,cell-12);c.fillText('?',x+cell/2,y+cell/2+1);}
  else c.fillRect(x+cell/2-2,y+cell/2-2,4,4);
}}
function hoverCell(id){
  if(hovered===id)return;
  const before=hovered;hovered=id;
  if(before!==null)paint(before);
  if(id!==null)paint(id);
}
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
  $('rewind').disabled=!auto.length;$('advance').disabled=done===n;
  const connected=Boolean(values[opening.join]);
  const k=works.findLastIndex(w=>connected&&100*p>=Number(w.dataset.find));
  const pinsChanged=k!==latestFind;
  latestFind=k;
  if(done===n)status.textContent='City restored. All six faces agree.';
  revealCity(p,connected);
  if(pinsChanged)layoutPins();
}
function input(n){if(selected===null){status.textContent='Pick an empty square on the cube first.';return;}
  if(values[selected]){status.textContent='Already set. Pick an empty square.';return;}
  if(n!==puzzle.answer[selected]){status.textContent=`${n} does not fit here. Check the neighbouring rows, columns and boxes.`;return;}
  values[selected]=n;done++;paint(selected);refreshMatches(0);status.textContent=`${n} confirmed. Pick the next square.`;progress();}
function assist(n,stopAtJoin=false){
  const previousDigit=selectedDigit();
  if(n<0){
    if(!auto.length)return;
    while(n++<0&&auto.length){const id=auto.pop();values[id]=0;done--;paint(id);}
    status.textContent='Survey rewound. Your own entries are kept.';
  }else{
    if(done===puzzle.order.length)return;
    for(const id of opening.order){
      if(values[id])continue;
      values[id]=puzzle.answer[id];auto.push(id);done++;paint(id);n--;
      if(!n||(stopAtJoin&&id===opening.join))break;
    }
    status.textContent='Survey advanced. Forced digits restored.';
  }
  refreshMatches(previousDigit);progress();
}
const saveKey='forma-urbis:districts-v1';
function saved(){try{return JSON.parse(sessionStorage.getItem(saveKey));}catch{return null;}}
function store(){try{sessionStorage.setItem(saveKey,JSON.stringify({seed,manual:puzzle.order.filter(id=>values[id]&&!auto.includes(id)),auto,spin:wantsSpin}));}catch{}}
function reset(snapshot){
  const ok=Number.isInteger(snapshot?.seed);
  // Fresh puzzles open with a deduction that needs both faces. The last seed guarantees one.
  const seeds=ok?[snapshot.seed]:[...Array.from({length:3},()=>Math.floor(Math.random()*4294967296)),314159];
  for(const next of seeds){
    seed=next;puzzle=makePuzzle(seed);opening=surveyOpening(puzzle);
    if(opening.candidates)break;
  }
  values=puzzle.given.slice();selected=null;hovered=null;position=null;done=0;bank=0;holdUntil=0;auto.length=0;
  if(ok){for(const [list,assisted] of [[snapshot.manual,false],[snapshot.auto,true]])if(Array.isArray(list))for(const id of list){if(!puzzle.order.includes(id)||values[id])continue;values[id]=puzzle.answer[id];done++;if(assisted)auto.push(id);}if(typeof snapshot.spin==='boolean')wantsSpin=snapshot.spin&&!reduced.matches;}
  for(const id of copies.keys())paint(id);
  showEvidence();orient(-1);spinning();progress();
  if(done<puzzle.order.length)status.textContent=ok&&done?'Survey resumed. Scroll to continue, or rewind automatic entries.':'Each row, column and 3×3 box uses 1–9. The blue cell is shared by two faces.';
}
for(let f=0;f<6;f++){
  const side=document.createElement('canvas');side.width=side.height=9*cell;side.className='face';side.dataset.f=f;side.style.setProperty('--turn',turns[f]);side.setAttribute('aria-hidden','true');cube.append(side);
  const c=side.getContext('2d',{alpha:false});c.font='bold 34px monospace';c.textAlign='center';c.textBaseline='middle';surfaces.push(c);
  grids[f].forEach((id,i)=>{if(!copies.has(id))copies.set(id,[]);copies.get(id).push([f,i]);});faceSelect.add(new Option(faces[f],f));}
cube.tabIndex=0;cube.setAttribute('role','group');cube.setAttribute('aria-label','Sudoku cube. Use arrow keys to select a square and type a digit. Use View to change face.');cube.setAttribute('aria-describedby','status');
for(let n=1;n<=9;n++){
  const b=document.createElement('button');b.type='button';b.textContent=n;
  b.style.setProperty('--angle',`${(n-1)*40}deg`);
  b.onclick=()=>input(n);$('keys').append(b);
}
cube.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;spinning();}});
cube.addEventListener('pointerleave',()=>{hoverCell(null);hovering=false;keyEdit=false;spinning();});
document.addEventListener('pointermove',e=>{if(keyEdit&&e.pointerType==='mouse'&&!cube.contains(e.target)){keyEdit=false;spinning();}},{passive:true});
cube.onfocus=()=>{keyEdit=cube.matches(':focus-visible');stopSpin();};cube.onblur=()=>{keyEdit=false;spinning();};
function cellIndex(e){
  const idx=v=>Math.max(0,Math.min(8,Math.floor(v*9/e.target.clientWidth)));
  return 9*idx(e.offsetY)+idx(e.offsetX);
}
cube.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||!e.target.matches('.face'))return;
  hovering=e.pointerType==='mouse';
  stopSpin();drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,f:+e.target.dataset.f,i:cellIndex(e)};cube.setPointerCapture(e.pointerId);});
function turnTo(x,y){
  const dx=x-drag.x,dy=y-drag.y,distance=Math.hypot(dx,dy);
  if(distance<(drag.moved?1:5))return;
  if(!drag.moved){drag.moved=true;hoverCell(null);cube.classList.add('dragging');table.classList.remove('face-view');faceSelect.value='-2';}
  axisX=-dy/distance;axisY=dx/distance;
  orientation=new DOMMatrix().rotateAxisAngle(axisX,axisY,0,distance*.48).multiply(orientation);
  drag.x=x;drag.y=y;
  if(!turnFrame)turnFrame=requestAnimationFrame(()=>{turnFrame=0;rotate();});
}
cube.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId)turnTo(e.clientX,e.clientY);
  else if(e.pointerType==='mouse'&&e.target.matches('.face'))hoverCell(grids[+e.target.dataset.f][cellIndex(e)]);
});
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
faceSelect.onchange=()=>{
  const f=Number(faceSelect.value);orient(f);
  if(f<0){spinning();return;}
  const face=grids[f],join=face.indexOf(opening.join);
  const i=join>=0&&!values[opening.join]?join:Math.max(0,face.findIndex(id=>!values[id]));
  select(f,i);keyEdit=true;
};
cube.onkeydown=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^[1-9]$/.test(e.key)){keyEdit=true;stopSpin();input(+e.key);e.preventDefault();return;}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();keyEdit=true;stopSpin();
  const {f,i}=position||{f:0,i:40};orient(f);select(f,Math.max(0,Math.min(8,Math.floor(i/9)+d[1]))*9+Math.max(0,Math.min(8,i%9+d[0])));};
$('refresh').onclick=()=>reset();$('advance').onclick=()=>assist(8,true);$('rewind').onclick=()=>assist(-8);
slider.oninput=()=>{const delta=slider.valueAsNumber-done;if(delta)assist(delta);};
$('spin').onclick=()=>setSpin(!wantsSpin);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;spinning();}).observe(cube);document.addEventListener('visibilitychange',spinning);reduced.addEventListener('change',()=>{if(reduced.matches)setSpin(false);});
document.querySelector('.stage').addEventListener('wheel',e=>{if(e.ctrlKey||drag||e.target.closest('button,input,select,a')||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);if(Math.sign(dy)!==Math.sign(bank))bank=0;
  if(!dy||(dy>0?done===puzzle.order.length:!auto.length))return;e.preventDefault();
  if(dy<0)holdUntil=0;
  if(performance.now()<holdUntil)return;
  bank+=dy;const n=Math.trunc(bank/14);
  if(n){
    const pending=!values[opening.join];
    bank%=14;assist(n,true);
    if(pending&&values[opening.join]){bank=0;holdUntil=performance.now()+500;}
  }
},{passive:false});
addEventListener('pagehide',store);addEventListener('pageshow',e=>{if(e.persisted){const s=saved();if(s)reset(s);hovering=cube.matches(':hover');bank=0;setSpin(wantsSpin);}});
reset(saved());setSpin(wantsSpin);loadCity().catch(()=>{
  table.classList.add('map-offline');
  $('surveyNote').textContent='Map unavailable. The puzzle and work index still work.';
});
