import assert from 'node:assert/strict';
import {grids,ids,makePuzzle,surveyOpening} from '../public/assets/atlas/surface.mjs';
assert.equal(ids.length,386);
assert.deepEqual(makePuzzle(314159),makePuzzle(314159)); // A returning tab must reconstruct the same clues and assist path.
const memberships=ids.map(id=>grids.filter(g=>g.includes(id)).length);
assert.deepEqual([1,2,3].map(n=>memberships.filter(x=>x===n).length),[294,84,8]);
const units=[];
for(const face of grids)for(let k=0;k<9;k++){
  units.push(face.filter((_,i)=>Math.floor(i/9)===k),face.filter((_,i)=>i%9===k),
    face.filter((_,i)=>Math.floor(i/27)*3+Math.floor(i%9/3)===k));
}
const digits=[1,2,3,4,5,6,7,8,9];
function checkPath({answer,given},order){
  const values=given.slice();
  for(const id of order){
    assert.equal(values[id],0);
    const used=new Set(units.filter(u=>u.includes(id)).flat().map(x=>values[x]));
    assert.deepEqual(digits.filter(n=>!used.has(n)),[answer[id]]);
    values[id]=answer[id];
  }
  assert.deepEqual(values,answer);
}
for(const seed of [100,314159,...Array.from({length:40},(_,i)=>i)]){
  const puzzle=makePuzzle(seed);
  const {answer,given,order}=puzzle;
  assert.equal(order.length,168);
  for(const u of units)assert.equal(u.map(id=>answer[id]).sort().join(''),'123456789');
  checkPath(puzzle,order);

  const opening=surveyOpening(puzzle);
  const {join,candidates}=opening;
  const row=Math.floor(grids[0].indexOf(join)/9);
  assert.ok(row>0&&row<8);
  assert.equal(grids[0][row*9+8],join);
  assert.equal(grids[1][row*9],join);
  if(candidates){
    assert.equal(given[join],0);
    assert.equal(opening.order[0],join);
    for(const [f,list] of candidates.entries()){
      const used=new Set(units.slice(f*27,(f+1)*27).filter(u=>u.includes(join)).flat().map(id=>given[id]));
      assert.ok(list.length>1);
      assert.deepEqual(list,digits.filter(n=>!used.has(n)));
    }
    assert.deepEqual(candidates[0].filter(n=>candidates[1].includes(n)),[answer[join]]);
    checkPath(puzzle,opening.order);
  }else assert.deepEqual(opening.order,order);
}
assert.ok(surveyOpening(makePuzzle(314159)).candidates);
assert.equal(surveyOpening(makePuzzle(100)).candidates,null);
console.log('42 seeded surfaces: shared cells, forced solve paths, joint opening and saved-seed fallback OK');
