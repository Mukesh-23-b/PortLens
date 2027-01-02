import test from 'node:test'
import assert from 'node:assert/strict'
import {training,practiceRole} from '../public/practice.js'
import {carrier,gantry,vehicle,terminal} from '../public/shipyard.js'
import {apply,newRun} from '../core/sim.js'
test('Training credentials map only to the matching demo duty',()=>{
 for(const [key,[code]] of Object.entries(training)){
  assert.equal(practiceRole(key+':'+code),key==='crane'?'operator':key)
  assert.equal(practiceRole(key+':'+code+':extra'),null)
 }
 for(const bad of ['driver:4821','viewer:6314','manager','',':',null])assert.equal(practiceRole(bad),null)
 const shift=newRun()
 assert.throws(()=>apply(shift,{action:'advance',clock:15,version:shift.version},practiceRole('crane:6314')))
})
test('Terminal models provide finite coordinates, matching colors, normals and lights',()=>{
 for(const model of [carrier(),terminal(),gantry(),vehicle()]){
  assert.ok(model.userData.lights.length)
  for(const {geometry:g} of model.children){
   assert.ok(g.attributes.position.count>0)
   assert.equal(g.attributes.position.count,g.attributes.color.count)
   assert.equal(g.attributes.position.count,g.attributes.normal.count)
   assert.ok(g.attributes.position.array.every(Number.isFinite))
   assert.ok(Number.isFinite(g.boundingSphere.radius))
  }
 }
})
