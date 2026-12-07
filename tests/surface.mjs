import assert from 'node:assert/strict';
import {grids,ids,makePuzzle} from '../public/assets/atlas/surface.mjs';
assert.equal(ids.length,386);
assert.deepEqual(makePuzzle(314159),makePuzzle(314159)); // A returning tab must reconstruct the same clues and assist path.
const memberships=ids.map(id=>grids.filter(g=>g.includes(id)).length);
assert.deepEqual([1,2,3].map(n=>memberships.filter(x=>x===n).length),[294,84,8]);
const units=[];
for(const face of grids)for(let k=0;k<9;k++){
  units.push(face.filter((_,i)=>Math.floor(i/9)===k),face.filter((_,i)=>i%9===k),
    face.filter((_,i)=>Math.floor(i/27)*3+Math.floor(i%9/3)===k));
}
for(let trial=0;trial<40;trial++){
  const {answer,given,order}=makePuzzle(); assert.equal(order.length,168);
  for(const u of units)assert.equal(u.map(id=>answer[id]).sort().join(''),'123456789');
  for(const id of order){
    assert.equal(given[id],0);
    const used=new Set(units.filter(u=>u.includes(id)).flat().map(x=>given[x]));
    assert.deepEqual([1,2,3,4,5,6,7,8,9].filter(n=>!used.has(n)),[answer[id]]);
    given[id]=answer[id];
  }
  assert.deepEqual(given,answer);
}
console.log('40 generated surfaces: 386 shared cells, 162 units, unique forced solve paths OK');
