import seed from './seed.js';
const copy = x=>JSON.parse(JSON.stringify(x));
const busy = b=>['approved','active','turnover'].includes(b.status);
const live = s=>s.bookings.filter(busy);
const vessel=(s,id)=>s.ships.find(x=>x.id===id);
const horizon=720;
const now=()=>Date.now()/1000;
export function newRun(run=1){return {...copy(seed),fleet:Array.from({length:8},(_,i)=>({id:"TR-"+(101+i),status:"available"})),run,updated:now(),rejected:[],clock_origin:new Date(Date.now()+19800000).toISOString().slice(0,10)+'T09:00:00+05:30'};}
function check(ok,msg){if(!ok)throw Error(msg)}
function number(value,lo,hi,whole=true){
  const n=Number(value);
  check(value!==''&&Number.isFinite(n)&&n>=lo&&n<=hi&&(!whole||Number.isInteger(n)), 'Enter '+(whole?'a whole number':'a number')+' between '+lo+' and '+hi+'.');
  return n;
}
function failure(x,b,c){
 if(x.status==='damage_hold')return 'Vessel held for inspection';
 if(x.stale)return 'Verify stale input';
 if(x.length_m>b.max_length_m)return 'Length limit exceeded';
 if(x.draft_m>b.max_draft_m)return 'Draft limit exceeded';
 if(b.status!=='open')return 'Confirm berth release';
 if(!c||c.status!=='ready')return 'Crane unavailable';
 return '';
}
function options(s,x,locked,policy='PortLens'){
 const rows=[],T=s.turnover_min+s.reserve_min;
 const other=vessel(s,'S1'),dur=x.handling_min;
 const used=new Map();
 for(const r of locked)for(const g of r.gate)used.set(g.time,(used.get(g.time)||0)+g.count);
 for(const b of s.berths)for(const c of s.cranes){
  if(c.berth!==b.id||failure(x,b,c)||(policy==='Fixed'&&b.id!==x.preferred_berth))continue;
  let start=Math.max(s.clock,x.ready_min);
  const occ=locked.filter(r=>r.berth===b.id||r.crane===c.id).map(r=>[r.start,r.release]);
  if(b.id==='A'&&x.id!=='S1'&&other.status!=='completed'&&other.status!=='damage_hold'){
   if(!locked.some(r=>r.ship==='S1')){
    const a=Math.max(s.clock,other.ready_min,s.protected.S1);
    occ.push([a,a+other.handling_min+T]);
   }
   if(policy==='Fixed')start=Math.max(start,other.ready_min+other.handling_min+T);
  }
  occ.sort((a,b)=>a[0]-b[0]);
  for(const [a,z] of occ){
    if(start+dur+T<=a)break;
    if(start<z&&start+dur+T>a)start=z;
  }
  const end=start+dur,release=end+T;
  if(release>horizon)continue;
  const latest=(occ.find(([a])=>a>=release)?.[0]??horizon)-dur-T;
  const gate=[];let demand=x.trucks;
  for(let t=Math.ceil(end/15)*15;t<900&&demand>0;t+=15){
    const n=Math.min(demand,s.gate.capacity-(used.get(t)||0));
    if(n>0){gate.push({time:t,count:n});demand-=n}
  }
  if(!demand)rows.push({ship:x.id,name:x.name,berth:b.id,crane:c.id,start,end,release,latest,gate,cargo:x.cargo,wait:start-x.ready_min,priority:x.priority});
 }
 return rows.sort((a,b)=>a.start-b.start||a.release-b.release||a.berth.localeCompare(b.berth));
}
function otherOpen(s){return !['completed','active','turnover','damage_hold'].includes(vessel(s,'S1').status)}
export function plan(s,policy='PortLens'){
 const begin=performance.now(),locked=live(s),pool=s.ships.filter(x=>!busy(x)&&!['completed','damage_hold'].includes(x.status)&&!s.rejected?.includes(x.id));
 pool.sort((a,b)=> (policy==='Fixed'?a.planned_min-b.planned_min:policy==='FIFO'?a.ready_min-b.ready_min:a.priority-b.priority)||a.ready_min-b.ready_min||a.id.localeCompare(b.id));
 const alternatives=Object.fromEntries(pool.map(x=>[x.id,options(s,x,locked,policy)]));
 let rows=[],bestWait=Infinity,bestEnd=Infinity,nodes=0; const limit=Math.max(80,Math.floor(2400/Math.max(pool.length,1)));
 function explore(todo,seq,wait,end){
  if(++nodes>limit)return;
  if(seq.length>rows.length||seq.length===rows.length&&(wait<bestWait||wait===bestWait&&end<bestEnd)){rows=seq;bestWait=wait;bestEnd=end}
  for(const x of todo){
   if(nodes>limit)break;
   for(const r of options(s,x,[...locked,...seq],policy)){
    explore(todo.filter(y=>y!==x),[...seq,r],wait+r.wait*(x.priority===1?12:4-x.priority),Math.max(end,r.release))
   }
  }
 }
 if(policy==='PortLens')explore(pool,[],0,0);
 else for(const x of pool){const r=options(s,x,[...locked,...rows],policy)[0];if(r)rows.push(r)}
 rows.sort((a,b)=>a.start-b.start);
 const blocked=Object.fromEntries(s.ships.filter(x=>!busy(x)&&x.status!=='completed').map(x=>[x.id,s.berths.map(b=>{
  const c=s.cranes.find(c=>c.berth===b.id&&c.status==='ready');
  return {berth:b.id,reason:failure(x,b,c)||(alternatives[x.id]?.some(r=>r.berth===b.id)?'Compatible':'No available slot')};
 })]));
 const k=vessel(s,'S2'),latest=s.protected.S1-k.handling_min-s.turnover_min-s.reserve_min;
 const valid=otherOpen(s)&&!!alternatives.S2?.some(r=>r.berth==='A'&&r.start<=latest);
 const reason=busy(k)||k.status==='completed'?'Kaveri is '+k.status:valid?'Kaveri fits before Aruna’s protected arrival':s.rejected?.includes('S2')?'Offer declined. Select Recompute to reconsider':s.clock>latest?'Window expired. Release would be too late':'Check the vessel, berth and crane status';
 return {rows,alternatives,blocked,window:{ship:'S2',berth:'A',latest,valid,remaining:latest-s.clock,reason},version:s.version,solver:'Resource constraint search',elapsed_ms:Math.round(performance.now()-begin),unserved:pool.filter(x=>!rows.some(r=>r.ship===x.id)).map(x=>x.id)};
}
function addShip(s,p){
 const id=String(p.id||'').trim(),name=String(p.name||'').trim();
 check(s.ships.length<25&&/^[a-z0-9_-]{1,16}$/i.test(id)&&name&&id.length<=16&&name.length<=60,'Enter a name and ID. Limit 25 vessels.');
 check(!['__proto__','constructor','prototype'].includes(id)&&!vessel(s,id),'Duplicate vessel ID');
 const x={id,name,status:Number(p.ready_min)>s.clock?'inbound':'waiting',preferred_berth:'A',model:'freighter',berth:null,stale:false,scene_x:90-30*((s.ships.length-6)%7),scene_z:106+Math.floor((s.ships.length-6)/7)*20};
 for(const [k,lo,hi] of [['planned_min',-360,720],['ready_min',-360,720],['priority',1,3],['cargo',1,10000],['trucks',0,100],['handling_min',1,500],['length_m',10,400],['draft_m',1,20]])x[k]=number(p[k],lo,hi,!k.endsWith('_m'));
 s.ships.push(x);
}
function reduce(db,p,role){
 check(p && typeof p.action==='string','Choose an action.');
 if(p.reason!==undefined)check(typeof p.reason==='string'&&p.reason.trim().length>0&&p.reason.length<200,'Enter a short reason.');
 if(p.ship!==undefined)check(!!vessel(db.state,p.ship),'Vessel not found.');
 if(['delay','ship_hold','crane_status'].includes(p.action))check(!!p.reason,'Enter a reason.');
 if(p.action==='crane_status')check(['ready','damaged','maintenance'].includes(p.status)&&db.state.cranes.some(c=>c.id===p.crane),'Check the crane and its status.');
 if(p.action==='stale')check(typeof p.value==='boolean','Invalid flag.');
 if(p.action==='weather')check(['Clear','Fog','Rain','Dusk'].includes(p.weather),'Unknown weather.');
 if(p.action==='import')check(typeof p.csv==='string'&&p.csv.length<=10000,'Select a small CSV file.');
 const s=db.state,a=p.action,x=vessel(s,p.ship),b=live(s).find(r=>r.ship===p.ship),record=(kind,reason,ship=null,crane=null,severity='amber')=>s.incidents.push({id:'I'+(s.incidents.length+1),ship,crane,kind,severity,reason,acknowledged:0,clock:s.clock});
 const permissions=new Map([['operator',['ack','crane_status','moved']],['maintenance',['ack','crane_status']],['gate',['gate','entry','exit','ack']],['driver',['collect','deliver']]])
 check(role==='manager'||permissions.get(role)?.includes(a),'Select the manager role to change the schedule.');
 check(s.version===p.version,'This plan changed. Refresh to review it.');
 if(['recompute','reset','gate','weather','crane_status','delay','ship_hold','clear_hold','edit_plan','import','add_ship','add_crane'].includes(a))s.rejected=[];
 if(a==='reset'){db.state=newRun(s.run+1)}
 else if(a==='add_truck'){
   const id=String(p.id||'').trim()
   check(/^[A-Z0-9_-]{1,14}$/i.test(id)&&s.fleet.length<40&&!s.fleet.some(t=>t.id===id),'Enter a unique truck ID. Limit 40 trucks.')
   s.fleet.push({id,status:'available'})
 }else if(['assign','entry','collect','exit','deliver'].includes(a)){
   const t=s.fleet.find(t=>t.id===p.id)
   const stages=['available','assigned','at gate','in transit','outbound','delivered']
   const idx=['assign','entry','collect','exit','deliver'].indexOf(a)
   check(t&&(t.status===stages[idx]||idx===0&&t.status==='delivered'),'This truck is not ready for that action.')
   if(a==='assign'){
     const record=b||s.bookings.find(z=>z.ship===p.ship&&z.status==='completed')
     check(record&&record.status!=='approved'&&!record.paused&&!record.inspection,'Choose a confirmed, available vessel.')
     const n=record.dispatched||0
     const slot=record.gate.flatMap(g=>Array(g.count).fill(g.time))[n]
     check(slot!==undefined,'All pickup slots have trucks.')
     record.dispatched=n+1;Object.assign(t,{ship:p.ship,slot,berth:record.berth})
   }else{
     const record=s.bookings.find(z=>z.ship===t.ship&&['active','turnover','completed'].includes(z.status))
     if(a==='entry'||a==='collect'){
       const slot=record?.gate.flatMap(g=>Array(g.count).fill(g.time))[t.slotIndex]??t.slot
       check(record&&!record.paused&&!record.inspection&&s.clock>=slot&&s.clock>=record.end,'Wait for the confirmed cargo pickup window.')
     }
   }
   if(a==='assign')t.slotIndex=(b||s.bookings.find(z=>z.ship===p.ship&&z.status==='completed')).dispatched-1
   t.status=stages[idx+1];t.time=s.clock
 }else if(a==='moved'){
   check(b?.status==='active'&&!b.paused,'Select an active crane job.')
   b.moved=number(p.count,b.moved||0,b.cargo)
 }else if(a==='add_ship')addShip(s,p);
 else if(a==='import'){
  const lines=p.csv.trim().split(/\r?\n/),keys=lines.shift().split(',').map(x=>x.trim());
  check(lines.length&&lines.length<=25,'Include 1–25 rows of data.');
  for(const [i,l] of lines.entries()){
   const values=l.split(',').map(x=>x.trim());
   try{check(values.length===keys.length,'Check column count.');addShip(s,Object.fromEntries(keys.map((k,j)=>[k,values[j]])))}catch(err){throw Error('CSV row '+(i+2)+': '+err.message)}
  }
 }else if(a==='add_crane'){
  const id=p.id.trim();
  check(/^[a-z0-9_-]{1,16}$/i.test(id)&&id.length<=16&&!s.cranes.some(c=>c.id===id)&&s.berths.some(q=>q.id===p.berth),'Check crane ID and berth.');
  check(s.cranes.length<15,'Demo limit of 15 cranes reached.');s.cranes.push({id,berth:p.berth,status:'ready'});
 }else if(a==='advance'){
  s.clock=number(p.clock,s.clock,900);
  for(const v of s.ships)if(['inbound','delayed'].includes(v.status)&&v.ready_min<=s.clock)v.status='waiting';
  for(const r of live(s)){
   const z=vessel(s,r.ship);
   if(r.status==='approved'&&s.clock>r.latest){r.status='expired';z.status='waiting'}
   if(r.status==='active'&&!r.paused&&s.clock>=r.end){z.status=r.status='turnover';r.moved=r.cargo}
  }
 }else if(a==='delay'){
  check(!['active','turnover','damage_hold','completed'].includes(x.status),'Only unstarted calls can be delayed.');
  x.ready_min=number(p.ready_min,s.clock,720);x.status='delayed';x.stale=false;
  if(x.id==='S1')s.protected.S1=x.ready_min;
  record('delay',p.reason,x.id);
 }else if(a==='crane_status'){
  const c=s.cranes.find(c=>c.id===p.crane);c.status=p.status;c.repairDue=p.status==='ready'||!p.minutes?null:s.clock+number(p.minutes,1,1440);c.note=p.reason;
  for(const r of live(s))if(r.status==='active'&&r.crane===p.crane){
   if(p.status!=='ready'&&!r.paused){r.paused=true;r.pauseTime=s.clock}
  }
  if(p.status!=='ready')record('crane_damage',p.reason,null,c.id,'red');
 }else if(a==='ship_hold'){
  check(x.status!=='completed','Completed visit');
  if(x.status==='active'){if(!b.paused){b.paused=true;b.pauseTime=s.clock}b.inspection=true}
  else if(x.status==='turnover')b.inspection=true;
  else x.status='damage_hold';
  record('vessel_damage',p.reason,x.id,null,'red');
 }else if(a==='resume'){
  check(b&&(b.paused||b.inspection),'No interruption on this visit.');
  if(b.paused){
   check(s.cranes.find(c=>c.id===b.crane).status==='ready','Restore crane availability in Resources first.');
   const diff=s.clock-b.pauseTime;
   b.end+=diff;b.release+=diff;b.interruption=(b.interruption||0)+diff;
   check(b.release<=900,'Insufficient time in this shift.');
   let demand=x.trucks; b.gate=[];
   const used={};for(const r of live(s))if(r!==b)for(const g of r.gate)used[g.time]=(used[g.time]||0)+g.count;
   for(let t=Math.ceil(b.end/15)*15;t<900&&demand>0;t+=15){
    const n=Math.min(demand,s.gate.capacity-(used[t]||0));
    if(n>0){b.gate.push({time:t,count:n});demand-=n}
   }
   check(!demand,'Increase gate capacity before resuming.');
  }
  for(const t of s.fleet||[])if(t.ship===b.ship&&t.status==='assigned')t.slot=b.gate.flatMap(g=>Array(g.count).fill(g.time))[t.slotIndex]
  b.paused=false;b.inspection=false;
 }else if(a==='clear_hold'){
  check(x.status==='damage_hold','No active hold');
  if(x.berth)s.berths.find(q=>q.id===x.berth).status='open';
  x.status='waiting';x.berth=null;
 }else if(a==='stale'){x.stale=p.value}
 else if(a==='ack'){s.incidents.find(i=>i.id===p.id).acknowledged=1}
 else if(a==='weather'){
  s.weather=p.weather;
  if(p.delay){
    for(const v of s.ships)if(['waiting','approved','delayed','inbound'].includes(v.status))v.ready_min+=number(p.delay,0,120);
    s.protected.S1=vessel(s,'S1').ready_min;record('weather',p.weather+' · '+p.delay+' min delay');
  }
 }else if(a==='gate'){
  const load={};for(const b of live(s).filter(b=>b.status!=='approved'))for(const g of b.gate)if(g.time>=s.clock)load[g.time]=(load[g.time]||0)+g.count;
  check(Math.max(0,...Object.values(load))<=Number(p.capacity),'Capacity cannot drop below committed gate appointments.');
  s.gate={capacity:number(p.capacity,1,30),internal_wait:number(p.internal_wait,0,40)};record('gate','Gate capacity updated');
 }else if(a==='rates'){
  for(const k of ['vessel','truck','crane'])s.rates[k]=number(p[k],0,1e7,false);
  for(const k of ['revenue','expenses'])s[k]=p[k]===null?null:number(p[k],0,1e12,false);
 }else if(a==='approve'||a==='reject'){
  const pp=plan(s),match=r=>r.ship===x.id&&r.berth===p.berth&&r.crane===p.crane;
  const r=pp.rows.find(match)||pp.alternatives[x.id]?.find(match);
  check(r&&r.latest>=s.clock,'Offer no longer available.');
  db.decisions.unshift({run:s.run,version:s.version,decision:a,record:copy(r)});
  if(a==='approve'){const fixed=plan({...copy(s),rejected:[]},'Fixed').rows.find(v=>v.ship===x.id);
  s.bookings.push({...r,baseline:fixed?.wait??null,status:'approved'});x.status='approved'}else s.rejected.push(x.id);
 }else if(a==='edit_plan'){
  check(!['active','turnover','completed'].includes(x.status),'Visit in progress');
  x.priority=number(p.priority,1,3);x.handling_min=number(p.handling_min,1,500);
  if(b){b.status='cancelled';x.status='waiting'}
 }else if(a==='start'){
  check(b?.status==='approved'&&s.clock>=b.start&&s.clock<=b.latest,'Use the simulation clock to reach the approved time.');
  const revised=options(s,x,live(s).filter(v=>v!==b)).find(r=>r.berth===b.berth&&r.crane===b.crane&&r.start===s.clock);
  check(revised,'Recheck release, holds and crane availability.');
  Object.assign(b,revised,{status:'active',actual_start:s.clock});
  x.status='active';x.berth=b.berth;s.berths.find(q=>q.id===b.berth).status='occupied';
 }else if(a==='release'){
  check(b?.status==='turnover'&&!b.inspection&&s.clock>=b.release,'Wait until turnover finishes.');
  x.status=b.status='completed';b.actual_release=s.clock;
  s.berths.find(q=>q.id===b.berth).status='open';x.berth=null;
  db.visits.unshift({run:s.run,ship:x.id,day:s.clock_origin.slice(0,10),record:{...copy(b),arrival:x.ready_min,actual_work_end:b.end,turnaround:s.clock-x.ready_min,estimated_wait_cost:round(b.wait*s.rates.vessel/60),saved_minutes:b.baseline==null?null:b.baseline-b.wait,avoided_cost:b.baseline==null?null:round((b.baseline-b.wait)*s.rates.vessel/60),handling:b.end-b.start,containers:x.cargo}});
 }else check(a==='recompute','Unknown action');
 if(['resume','delay','gate','ship_hold','clear_hold','weather','stale','crane_status'].includes(a))for(const r of live(s))if(r.status==='approved'){
   r.status='review';const v=vessel(s,r.ship);if(v.status==='approved')v.status='waiting';
 }
 check(JSON.stringify(db.state).length<95000,'Archive this shift and start a new run.');
 const {csv,version,action,...detail}=p;
 db.events.unshift({run:s.run,clock:s.clock,kind:a,actor:role,detail,stamp:new Date().toISOString()});
 s.version++;s.updated=now();
}
const round=n=>Math.round(n*100)/100;
export function report(s){
 const base=copy(s);base.clock=0;base.bookings=[];base.rejected=[];
 for(const x of base.ships)if(busy(x)||x.status==='completed')x.status='waiting';
 for(const b of base.berths)if(!base.ships.some(x=>x.status==='damage_hold'&&x.berth===b.id))b.status='open';
 const results=['Fixed','FIFO','PortLens'].map(policy=>{
  const {rows,unserved}=plan(base,policy),completed=rows.map(r=>r.ship).sort();
  let elapsed=0,work=0,wait=0,truck=0,overflow=0,truck_minutes=0,conflicts=0;
  const delta=Array(901).fill(0),counts={};
  for(const [i,r] of rows.entries()){
   elapsed+=r.release-vessel(s,r.ship).ready_min;
   work+=r.end-r.start;wait+=r.wait;
   for(const g of r.gate){
    counts[g.time]=(counts[g.time]||0)+g.count;
    if(counts[g.time]>s.gate.capacity||g.time<r.end)conflicts++;
    truck+=g.count*(g.time-r.end);delta[r.end]+=g.count;delta[g.time]-=g.count;
   }
   for(const q of rows.slice(0,i))if((q.crane===r.crane||q.berth===r.berth)&&r.start<q.release&&q.start<r.release)conflicts++;
  }
  let queue=0;for(const a of delta){queue+=a;const e=Math.max(0,queue-s.gate.internal_wait);overflow=Math.max(overflow,e);truck_minutes+=e}
  const idle=Math.max(0,s.cranes.filter(c=>c.status==='ready').length*horizon-work);
  return {policy,completed,unserved,turnaround:round(elapsed/Math.max(1,rows.length)),idle_hours:round(idle/60),overflow,truck_minutes,waiting_hours:round(wait/60),conflicts,cost:round((wait*s.rates.vessel+idle*s.rates.crane+truck*s.rates.truck)/60)};
 });
 for(const r of results)r.savings=JSON.stringify(r.completed)===JSON.stringify(results[2].completed)?round(r.cost-results[2].cost):null;
 return {results,rates:s.rates,profit:s.revenue===null||s.expenses===null?null:round(s.revenue-s.expenses)};
}

export function apply(state,action,role){
 const db={state:copy(state),visits:[],events:[],decisions:[]};
 reduce(db,action,role);
 const ledger={event:db.events[0],decision:db.decisions[0],visit:db.visits[0]};
 if(action.action==='reset'){ledger.event.run=db.state.run;ledger.event.clock=0}
 return {state:db.state,ledger};
}
