import {apply,plan,report,newRun} from '../core/sim.js'
import test from 'node:test'
import assert from 'node:assert/strict'
const offer={ship:'S2',berth:'A',crane:'QA'}
function scenario(){
 let s=newRun()
 return [(action,data={},role='manager')=>{
 const {state,ledger}=apply(s,{version:s.version,action,...data},role)
 s=state;return ledger
 },()=>s]
}
test('Last valid minute and the first minute after expiry',()=>{
 const [a,get]=scenario()
 a('approve',offer);a('advance',{clock:15});a('start',offer);assert.equal(get().bookings[0].release,120)
 a('reset');a('approve',offer);a('advance',{clock:16});assert.throws(()=>a('start',offer));assert.equal(plan(get()).window.valid,false)
})
test('Crane repair, gate splitting, turnover and visit savings',()=>{
 const [a,get]=scenario();a('approve',offer);a('start',offer);a('advance',{clock:30})
 a('crane_status',{crane:'QA',status:'damaged',reason:'Inspection'},'operator')
 a('advance',{clock:40});assert.throws(()=>a('resume',offer))
 a('crane_status',{crane:'QA',status:'ready',reason:'Inspected'},'operator')
 a('resume',offer);assert.equal(get().bookings[0].end,100)
 assert.deepEqual(get().bookings[0].gate,[{time:105,count:4},{time:120,count:2}]);a('advance',{clock:100});assert.throws(()=>a('release',offer))
 a('advance',{clock:115});const {visit}=a('release',offer);assert.equal(visit.record.turnaround,115);assert.equal(visit.record.avoided_cost,49000)
})
test('Role checks, invalid flags, stale updates, imports and profit',()=>{
 const [a,get]=scenario()
 assert.throws(()=>a('approve',offer,'operator'));assert.throws(()=>a('ack',{id:'I1'},'viewer'));assert.throws(()=>a('advance',{version:0,clock:30}))
 assert.throws(()=>a('crane_status',{status:'bad',crane:'QA',reason:'test'}))
 const csv='id,name,length_m,draft_m,planned_min,ready_min,handling_min,priority,cargo,trucks\nS7,Sindhu,160,8.4,100,100,90,2,120,6'
 a('import',{csv});assert.throws(()=>a('import',{csv}));assert.equal(get().ships.length,7)
 a('rates',{vessel:1100,crane:300,truck:50,revenue:55000,expenses:33000});assert.equal(report(get()).profit,22000)
 assert.equal(report(get()).results[2].conflicts,0)
})
test('Inspection hold, clearance, rejection and ETA change',()=>{
 const [a,get]=scenario();a('reject',offer);assert.equal(plan(get()).window.valid,false);a('recompute')
 a('approve',offer);a('delay',{ship:'S1',ready_min:90,reason:'Update'});assert.equal(get().bookings[0].status,'review');assert.equal(plan(get()).window.valid,false)
 a('clear_hold',{ship:'S3'});assert.equal(get().berths[2].status,'open')
})
test('Normal shift completion stores separate metrics',()=>{
 const [a,get]=scenario()
 a('approve',offer);a('start',offer);a('advance',{clock:105})
 const {visit}=a('release',offer)
 assert.equal(visit.record.cargo,155);assert.equal(visit.record.turnaround,105);assert.equal(visit.record.saved_minutes,245)
 assert.equal(visit.record.avoided_cost,49000);assert.equal(report(get()).profit,null)
})

test('Gate and driver share a pickup with a hard time window',()=>{
 const [a,get]=scenario(), truck={id:'TR-101',ship:'S2'}
 a('approve',offer);assert.throws(()=>a('assign',truck));a('start',offer)
 a('moved',{...offer,count:41},'operator')
 assert.equal(get().bookings[0].moved,41)
 assert.throws(()=>a('moved',{...offer,count:40},'operator'))
 a('assign',truck);assert.throws(()=>a('entry',truck,'gate'))
 a('advance',{clock:90});assert.throws(()=>a('entry',truck,'driver'))
 a('entry',truck,'gate');a('collect',truck,'driver');a('exit',truck,'gate')
 a('deliver',truck,'driver');assert.equal(get().fleet[0].status,'delivered')
})
test('Rescheduled trucks respect the revised berth window after a fault',()=>{
 const [a,get]=scenario(), truck={id:'TR-102',ship:'S2'}
 a('approve',offer);a('start',offer);a('assign',truck);a('advance',{clock:30})
 a('crane_status',{crane:'QA',status:'damaged',reason:'Sensor error'},'operator')
 a('advance',{clock:55});a('crane_status',{crane:'QA',status:'ready',reason:'Test passed'},'maintenance')
 a('resume',offer);assert.equal(get().fleet[1].slot,120)
 a('advance',{clock:90});assert.throws(()=>a('entry',truck,'gate'))
 a('advance',{clock:120});a('entry',truck,'gate')
})
