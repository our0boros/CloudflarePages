// Coordinates in the Rust core are shared by position. These maps orient the
// six *screen* grids (left → right, top → bottom) so adjacent CSS edges touch.
export const faces = ['Front','Right','Back','Left','Top','Bottom'];
const xyz = [(u,v)=>[u,8-v,8],(u,v)=>[8,8-v,8-u],(u,v)=>[8-u,8-v,0],
  (u,v)=>[0,8-v,u],(u,v)=>[u,8,v],(u,v)=>[u,0,8-v]];
export const grids = xyz.map(to => Array.from({length:81},(_,i)=>{
  const [x,y,z]=to(i%9,Math.floor(i/9)); return x+9*y+81*z;
}));
export const ids = [...new Set(grids.flat())];
const digits = [1,2,3,4,5,6,7,8,9];
const faceUnits = grids.map(g=>Array.from({length:9},(_,i)=>{
  const line=Array.from({length:9},(_,j)=>j);
  return [g.slice(i*9,i*9+9),line.map(j=>g[j*9+i]),
    line.map(j=>g[(Math.floor(i/3)*3+Math.floor(j/3))*9+i%3*3+j%3])];
}).flat());
const peers=Array.from({length:729},()=>new Set());
for(const unit of faceUnits.flat()) for(const id of unit) for(const other of unit) if(other!==id) peers[id].add(other);
const surveyEdge=[4,3,5,2,6,1,7].map(row=>grids[0][row*9+8]);
export function surveyOpening({given,order}){
  for(const join of surveyEdge){
    if(given[join])continue;
    const candidates=faceUnits.slice(0,2).map(units=>{
      const used=new Set(units.filter(unit=>unit.includes(join)).flat().map(id=>given[id]));
      return digits.filter(digit=>!used.has(digit));
    });
    const [front,right]=candidates;
    if(front.length<2||right.length<2||front.filter(digit=>right.includes(digit)).length!==1)continue;
    // Moving an already forced clue to the front preserves later deductions.
    return {join,candidates,order:[join,...order.filter(id=>id!==join)]};
  }
  // Keep the original path for saved puzzles without an opening deduction across both faces.
  return {join:order.find(id=>surveyEdge.includes(id))??surveyEdge[0],candidates:null,order};
}
export function makePuzzle(seed=Math.floor(Math.random()*4294967296)){
  function shuffle(items){ for(let i=items.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed/4294967296*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items; }
  // Two ternary digits per axis. The low trits of x,y,z use three pairwise
  // independent directions in F3², making every aligned 3×3 box bijective.
  const symbols=shuffle([...digits]);
  const axes=Array.from({length:3},()=>shuffle([0,1,2]).flatMap(b=>shuffle([0,1,2]).map(a=>3*b+a)));
  const answer=new Uint8Array(729);
  for(const id of ids){
    const [x,y,z]=axes.map((p,a)=>p[Math.floor(id/9**a)%9]);
    answer[id]=symbols[((x%3+Math.floor(y/3)+z%3)%3)*3+(Math.floor(x/3)+y%3+z%3+Math.floor(z/3))%3];
  }
  const given=answer.slice(), order=[];
  // Remove only a forced single. Reversing this removal order is a witness
  // that the puzzle is uniquely solvable without guesses, across all faces.
  for(const id of shuffle([...ids])){
    const mask=[...peers[id]].reduce((bits,p)=>bits | (1<<given[p]),0)&1022;
    if((mask | (1<<answer[id]))===1022){given[id]=0;order.push(id);}
    if(order.length===168)break;
  }
  return {answer,given,order:order.reverse()};
}
