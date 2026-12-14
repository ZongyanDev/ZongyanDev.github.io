import test from 'node:test'
import assert from 'node:assert/strict'
import { step, destination } from '../pet.js'

test('pointer targets stay inside desktop and mobile viewports',()=>{
  for (const [width,height,size] of [[320,568,58],[1440,900,74]]) {
    for (const x of [0,width/2,width]) for(const y of [0,height]) {
      const target=destination({x,y},width,height,size,true)
      assert.ok(target.x>=8 && target.x+size<=width-8)
      assert.ok(target.y>=8 && target.y+size<=height-12)
      assert.equal(destination({x,y},width,height,size,false).y,height-size-12)
    }
  }
})
test('follow speed is bounded, with no overshoot or drift',()=>{
  const p={x:0,y:0}, goal={x:6,y:8}
  assert.deepEqual(step(p,goal,5),{x:3,y:4})
  assert.deepEqual(step(p,goal,20),goal)
  assert.deepEqual(step(goal,goal,10),goal)
})
