import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../studio/game.js'
test('selection is dark until one shared exposure, later changes cannot overwrite it',()=>{
 for(let i=0;i<32;i++){
  const g=new Game();g.round();g.turn(i)
  assert.equal(g.lit,32)
  g.submit(1);assert.equal(g.phase,'choose')
  g.expose();g.turn((i+1)%32);g.expose();g.round()
  assert.equal(g.lit,i);assert.equal(g.spent,i)
  g.submit(g.real);g.submit(g.real);assert.equal(g.score,1)
  g.turn((i+1)%32);assert.equal(g.spent,i)
 }
})
test('no shadow round rewards uncertainty, reset clears answers and score',()=>{
 const g=new Game()
 for(let j=0;j<4;j++){
   g.round();g.expose();g.submit(j===3?2:g.real)
   assert.equal(g.score,j+1)
 }
 g.round();assert.equal(g.phase,'learn');assert.equal(g.score,0)
 assert.equal(g.spent,null);assert.equal(g.answer,null)
})

