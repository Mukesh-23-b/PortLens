import {practiceLogin} from './practice.js'
const trainingMode=new URLSearchParams(location.search).has('demo')
let trainingPair=null
let frames,at=-1,previousRole='manager';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])), fmt=n=>{let x=540+Number(n);return String(Math.floor(x/60)%24).padStart(2,'0')+':'+String((x%60+60)%60).padStart(2,'0')}, money=n=>n==null?'Unavailable':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
let state,proposal,role='manager',scene,view='approach',current='overview',history,report,filter='',loading=false;
let toastTimer;function toast(t,error=false){$('notice').textContent=t;$('notice').className=error?'error':'';$('notice').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').style.display='none',5000)}

$('role').onchange=refresh;
$('newScenario').onclick=()=>{if(manager()&&confirm('Archive this run and start a new simulation?')){filter='';$('vesselSearch').value='';safeAction('reset');open('overview')}};
async function showStep(i){
 at=i;const f=frames[i];
 $('caption').textContent=f.caption;
 Array.from($('steps').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 await refresh();
 camera(i===0?'Aerial':'Quay')
}
const exitWalk=document.createElement('button')
exitWalk.textContent='Exit demo'
exitWalk.onclick=()=>$('replay').click()
$('walk').append(exitWalk)
$('replay').onclick=async()=>{pause();
 if(at>=0){
   at=-1;$('walk').hidden=true;$('role').disabled=trainingMode;$('role').value=previousRole;$('replay').textContent='Watch demo';$('focus').value='A';
   open('overview');await refresh();camera('Aerial');return;
 }
 try{
   if(!frames){
    const r=await fetch('/replay.json');if(!r.ok)throw Error('Could not load the replay.');
    frames=await r.json();
    frames.forEach((item,i)=>{const button=document.createElement('button');button.textContent=item.title;button.onclick=()=>showStep(i);$('steps').append(button)})
   }
   previousRole=$('role').value;$('focus').value='A';$('walk').hidden=false;$('role').value='viewer';$('role').disabled=true;$('replay').textContent='Exit demo';
   open('overview');await showStep(0)
 }catch(e){toast(e.message,true)}
};
function safeAction(a,p){action(a,p).catch(()=>{})}
const labels={settings:'Settings',fleet:'Trucks & gate',simulate:'Simulation lab',overview:'Visakhapatnam Port',vessels:'Vessel queue',resources:'Resource management',incidents:'Incident management',planner:'Cooperative planner',history:'Visit history',reports:'Analytics & economics'};
function open(p){
 document.body.classList.remove('menuOpen')
 if(!state)return
 if(p!=='settings')lockVault()
 if(p==='portview'){open('overview');$('port').classList.add('enlarged');camera('3D');return}
 if(p==='approvals'){open('planner');$('proposals').scrollIntoView({block:'center'});return}
 if(p==='simulate')targets()
 if(p==='vessels'&&!filter)selected=''
 $('port').classList.remove('enlarged');current=p;document.querySelectorAll('.page').forEach(x=>x.hidden=x.id!==p);document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('pageTitle').textContent=labels[p];window.scrollTo(0,0);if(p==='history')loadHistory();if(p==='reports')loadReport();if(p==='vessels'){$('vesselSearch').value=filter;renderVessels()}}
document.querySelectorAll('nav button').forEach(x=>x.onclick=()=>{filter='';open(x.dataset.page)});document.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>{if(x.dataset.open==='vessels')filter='';open(x.dataset.open)});
$('commandGo').onclick=()=>{let q=$('command').value.toLowerCase().trim();let item=state?.ships.find(v=>q===v.id.toLowerCase()||q&&v.name.toLowerCase().includes(q));if(item)return inspect(item.id);if(/truck|gate/.test(q))return open('fleet');if(/alert|fault/.test(q))return open('incidents');if(/demo|simulate/.test(q))return open('simulate');if(q.includes('delay')){filter='delayed';open('vessels')}else if(q.includes('ship')||q.includes('vessel')){filter='';open('vessels')}else if(q.includes('crane')||q.includes('gate')||q.includes('berth'))open('resources');else if(q.includes('cost')||q.includes('report'))open('reports');else if(q.includes('plan'))open('planner');else if(q.includes('incident'))open('incidents');else toast('Supported commands: show delayed ships, cranes, gate, planner, incidents, reports',true)};
$('command').onkeydown=e=>{if(e.key==='Enter')$('commandGo').click()};
function status(s){let cl=['active','ready','open','completed'].includes(s)?'good':s.includes('damage')||s.includes('hold')||s==='expired'?'bad':'warn';return '<span class="tag '+cl+'">'+esc(s.replaceAll('_',' '))+'</span>'}
const manager=()=>role==='manager', operator=()=>['manager','operator','maintenance','gate'].includes(role), dis=()=>manager()?'':' disabled', opdis=()=>operator()?'':' disabled';
function renderAll(){if(!state)return;$('clock').textContent=fmt(state.clock);$('runId').textContent=String(state.run).padStart(3,'0');$('newScenario').disabled=!manager();$('lastUpdate').textContent=at>=0?'Recorded simulation · Run '+state.run:'Updated '+new Date(state.updated*1000).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour12:false})+' IST · Cloud shift';$('weather').value=state.weather;$('weather').disabled=!manager();$('incidentCount').textContent=state.incidents.filter(i=>!i.acknowledged).length;
 $('plannerWindow').innerHTML=windowHtml();renderVessels();renderResources();renderIncidents();renderPlanner();scene?.update(state);home();extras();
 for(let id of ['addVessel','importCsv','addCrane','simulateWeather','recompute','advance15','advance1','setClock','resetRun','editRates'])$(id).disabled=!manager();
}
function windowHtml(){let w=proposal.window;if(!w)return '<p>No protected arrival window.</p>';return '<div class="tag '+(w.valid?'good':'bad')+'">'+(w.valid?'Eligible for review':'Unavailable')+'</div><div class="offer '+(w.valid?'':'expired')+'"><small>KAVERI · BERTH A</small><div class="countdown '+(w.valid?'':'expired')+'">'+(w.valid?Math.max(0,w.remaining)+' min':(w.reason.startsWith('Kaveri is')?state.ships.find(x=>x.id==='S2').status:w.remaining<0?'Expired':'On hold'))+'</div><p>'+(w.valid?'Time left to start':'Current status')+'</p><div class="details"><div><small>Latest start</small><strong>'+fmt(w.latest)+'</strong></div><div><small>Protected arrival</small><strong>'+fmt(state.protected.S1)+'</strong></div><div><small>Handling</small><strong>'+(state.ships.find(s=>s.id==='S2')?.handling_min||0)+' min</strong></div><div><small>Turnover</small><strong>'+state.turnover_min+' min</strong></div></div></div><div class="reason">'+esc(w.reason)+'.</div>'}
function incidentHtml(i,complete){return '<div class="mini-row"><div><strong><span class="dot '+(i.severity==='red'?'red':'amber')+'"></span>'+esc(i.kind.replaceAll('_',' '))+' '+esc(i.ship||i.crane||'')+'</strong><small>'+esc(i.reason)+'</small></div>'+(i.acknowledged?'<span class="tag good">Acknowledged</span>':complete?'<button data-ack="'+esc(i.id)+'"'+opdis()+'>Acknowledge</button>':'<span class="tag '+(i.severity==='red'?'bad':'warn')+'">Open</span>')+'</div>'}
function renderVessels(){let q=($('vesselSearch').value||filter).toLowerCase();let list=state.ships.filter(s=>JSON.stringify([s.name,s.id,s.status]).toLowerCase().includes(q));$('vesselTable').innerHTML='<table><thead><tr><th>VESSEL</th><th>ETA / READY</th><th>CARGO</th><th>SIZE / DRAFT</th><th>PRIORITY</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+list.map(s=>'<tr><td><button class="link" data-inspect="'+esc(s.id)+'">'+esc(s.name)+'</button><br><small>'+esc(s.id)+'</small></td><td>'+fmt(s.ready_min)+'</td><td>'+s.cargo+'</td><td>'+s.length_m+'m / '+s.draft_m+'m</td><td>'+s.priority+'</td><td>'+status(s.status)+(s.stale?' <span class="tag bad">Stale</span>':'')+'</td><td><button data-delay="'+esc(s.id)+'"'+dis()+'>ETA</button> <button data-hold="'+esc(s.id)+'"'+dis()+'>'+ (s.status==='damage_hold'?'Clear hold':'Hold')+'</button> <button data-stale="'+esc(s.id)+'"'+dis()+'>'+ (s.stale?'Verify':'Stale test')+'</button></td></tr>').join('')+'</tbody></table>';
 $('vesselTable').querySelectorAll('[data-delay]').forEach(b=>b.onclick=()=>{let s=state.ships.find(s=>s.id===b.dataset.delay);modal('Update arrival: '+s.name,[['ready_min','Revised readiness (minutes after 09:00)','number',s.ready_min],['reason','Reason','text','Weather / arrival update']],p=>action('delay',{ship:s.id,...p}))});
 showShip(); $('vesselTable').querySelectorAll('[data-hold]').forEach(b=>b.onclick=()=>{let s=state.ships.find(s=>s.id===b.dataset.hold);if(s.status==='damage_hold'){if(confirm('Confirm inspection clearance (simulation)?'))safeAction('clear_hold',{ship:s.id})}else modal('Report vessel hold',[['reason','Incident reason','text','Inspection required']],p=>action('ship_hold',{ship:s.id,...p}))});
 $('vesselTable').querySelectorAll('[data-stale]').forEach(b=>b.onclick=()=>{let s=state.ships.find(s=>s.id===b.dataset.stale);safeAction('stale',{ship:s.id,value:!s.stale})})}
$('vesselSearch').oninput=()=>{filter=$('vesselSearch').value;renderVessels()};
function renderResources(){$('resourcesGrid').innerHTML=state.berths.map(b=>'<div class="panel resource-card"><span class="tiny">BERTH '+esc(b.id)+'</span><h2>Quay '+esc(b.id)+'</h2><p>'+b.max_length_m+'m max · '+b.max_draft_m+'m draft</p>'+status(b.status)+state.cranes.filter(c=>c.berth===b.id).map(c=>'<div class="row"><strong>Crane '+esc(c.id)+'</strong> '+status(live().some(b=>b.crane===c.id&&b.status==='active'&&!b.paused)?'active':c.status)+'<div class="actions"><button data-crane="'+esc(c.id)+'"'+opdis()+'>Update status</button></div></div>').join('')+'</div>').join('');
 $('resourcesGrid').querySelectorAll('[data-crane]').forEach(b=>b.onclick=()=>modal('Crane '+b.dataset.crane,[['status','Status','select',state.cranes.find(c=>c.id===b.dataset.crane).status,['ready','damaged','maintenance']],['reason','Reason','text','Operator update'],['minutes','Estimated repair minutes (optional)','optional','']],p=>action('crane_status',{crane:b.dataset.crane,...p})));
 $('gatePanel').innerHTML='<h2>Truck gate capacity</h2><div class="details"><div><small>Appointments per 15 minutes</small><strong>'+state.gate.capacity+'</strong></div><div><small>Internal queue capacity</small><strong>'+state.gate.internal_wait+'</strong></div></div><button id="gateEdit" class="primary"'+opdis()+'>Update gate capacity</button><h3>Gate rush scenario</h3><p>If Kaveri’s '+(state.ships.find(s=>s.id==='S2')?.trucks||0)+' trucks arrive in one slot: '+Math.max(0,(state.ships.find(s=>s.id==='S2')?.trucks||0)-state.gate.capacity-state.gate.internal_wait)+' outside waiting area. Appointment splitting avoids this assumed rush.</p><h3>Planned pickup slots</h3>'+[...live(),...proposal.rows].flatMap(r=>r.gate.map(g=>'<div class="mini-row"><span>'+esc(r.name)+' · '+fmt(g.time)+'</span><strong>'+g.count+' trucks</strong></div>')).join('');$('gateEdit').onclick=()=>modal('Gate capacity',[['capacity','Capacity per slot','number',state.gate.capacity],['internal_wait','Internal waiting places','number',state.gate.internal_wait]],p=>action('gate',p))}
function renderIncidents(){$('incidentList').innerHTML=state.incidents.slice().reverse().map(i=>incidentHtml(i,true)).join('');$('incidentList').querySelectorAll('[data-ack]').forEach(b=>b.onclick=()=>safeAction('ack',{id:b.dataset.ack}))}
function renderPlanner(){$('proposals').innerHTML='<p>'+esc(proposal.solver)+' · '+proposal.elapsed_ms+' ms · Version '+proposal.version+'</p>'+proposal.rows.map(r=>'<div class="proposal-row"><strong>'+esc(r.name)+' · Berth '+esc(r.berth)+' / '+esc(r.crane)+'</strong><p>'+fmt(r.start)+'–'+fmt(r.release)+' · Work end '+fmt(r.end)+' · Latest start '+fmt(r.latest)+' · '+r.wait+' min wait</p><small>Truck slots: '+r.gate.map(g=>fmt(g.time)+' ('+g.count+')').join(', ')+'</small><div class="actions"><button class="primary" data-plan="'+esc(r.ship)+'"'+dis()+'>Approve</button><button data-reject="'+esc(r.ship)+'"'+dis()+'>Reject</button><button data-edit="'+esc(r.ship)+'"'+dis()+'>Edit inputs</button></div></div>').join('')+(proposal.unserved.length?'<p>Unserved: '+proposal.unserved.map(esc).join(', ')+'</p>':'');
 $('proposals').innerHTML+='<h3>Alternative resource options</h3>'+Object.entries(proposal.alternatives||{}).flatMap(([id,rs])=>rs.filter(r=>!proposal.rows.some(x=>x.ship===id&&x.berth===r.berth&&x.crane===r.crane)).map(r=>'<div class="mini-row"><div><strong>'+esc(r.name)+' · '+esc(r.berth)+' / '+esc(r.crane)+'</strong><small>'+fmt(r.start)+'–'+fmt(r.release)+' · latest '+fmt(r.latest)+'</small></div><button data-alt="'+esc(r.ship)+'" data-berth="'+esc(r.berth)+'" data-crane="'+esc(r.crane)+'"'+dis()+'>Approve alternative</button></div>')).join('');
 $('proposals').querySelectorAll('[data-alt]').forEach(b=>b.onclick=()=>{if(confirm('Approve alternative and recompute remaining plan?'))safeAction('approve',{ship:b.dataset.alt,berth:b.dataset.berth,crane:b.dataset.crane})});
 function row(id){return proposal.rows.find(r=>r.ship===id)}
 $('proposals').querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{let r=row(b.dataset.plan);if(confirm('Approve '+r.name+' at '+fmt(r.start)+'? Simulation only.'))safeAction('approve',{ship:r.ship,berth:r.berth,crane:r.crane})});
 $('proposals').querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>{let r=row(b.dataset.reject);safeAction('reject',{ship:r.ship,berth:r.berth,crane:r.crane})});
 $('proposals').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{let s=state.ships.find(s=>s.id===b.dataset.edit);modal('Edit proposal inputs',[['handling_min','Handling minutes','number',s.handling_min],['priority','Priority (1 = urgent)','number',s.priority]],p=>action('edit_plan',{ship:s.id,...p}))});
 $('timeline').innerHTML=state.berths.map(b=>'<div class="timeline-label">Berth '+esc(b.id)+'</div><div class="timeline-row">'+[...state.bookings.filter(r=>['approved','active','turnover'].includes(r.status)),...proposal.rows].filter(r=>r.berth===b.id).map(r=>'<div class="timeline-bar '+(r.status?'approved':'')+'" style="left:'+Math.max(0,r.start/720*100)+'%;width:'+Math.min(100-r.start/720*100,(r.release-r.start)/720*100)+'%" title="'+esc(r.name)+' '+fmt(r.start)+'–'+fmt(r.release)+'">'+esc(r.name)+'</div>').join('')+'</div>').join('')+'<small>09:00 · 12:00 · 15:00 · 18:00 · 21:00</small>';
 $('bookings').innerHTML=state.bookings.slice().reverse().map(r=>'<div class="proposal-row"><strong>'+esc(r.name)+' · '+esc(r.berth)+'</strong> '+status(r.status)+'<p>'+fmt(r.start)+'–'+fmt(r.release)+'</p>'+(r.inspection||r.paused?'<button data-resume="'+esc(r.ship)+'"'+dis()+'>Confirm clearance</button>':r.status==='approved'?'<button data-start="'+esc(r.ship)+'"'+dis()+'>Start unloading</button>':r.status==='turnover'?'<button data-release="'+esc(r.ship)+'"'+dis()+'>Confirm berth release</button>':r.status==='active'?'<p>Handling in progress · advance simulation clock</p>':'')+'</div>').join('')||'<p>Approve a proposal to confirm its start here.</p>';
 $('bookings').querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>resume(b.dataset.resume));$('bookings').querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>safeAction('start',{ship:b.dataset.start}));$('bookings').querySelectorAll('[data-release]').forEach(b=>b.onclick=()=>safeAction('release',{ship:b.dataset.release}));
 $('blocks').innerHTML=Object.entries(proposal.blocked).map(([id,rs])=>'<div class="blocked-row"><strong>'+esc(state.ships.find(s=>s.id===id)?.name||id)+'</strong>'+rs.map(r=>'<span class="tag '+(r.reason.startsWith('Compatible')?'good':'warn')+'">'+esc(r.berth)+' · '+esc(r.reason)+'</span>').join('')+'</div>').join('');
}
$('recompute').onclick=()=>safeAction('recompute');$('advance15').onclick=()=>safeAction('advance',{clock:state.clock+15});$('advance1').onclick=()=>safeAction('advance',{clock:state.clock+1});$('setClock').onclick=()=>modal('Set simulation clock',[['clock','Minutes after 09:00 IST','number',state.clock]],p=>action('advance',p));
$('addVessel').onclick=()=>modal('Add vessel',[['id','Vessel ID','text','S'+(state.ships.length+1)],['name','Vessel name','text',''],['length_m','Length (m)','number',185],['draft_m','Draft (m)','number',9],['planned_min','Planned arrival (minutes after 09:00)','number',state.clock],['ready_min','Ready time (minutes after 09:00)','number',state.clock],['handling_min','Handling minutes','number',90],['priority','Priority 1–3','number',2],['cargo','Containers','number',150],['trucks','Truck pickups','number',6]],p=>action('add_ship',p));
$('addCrane').onclick=()=>modal('Add crane',[['id','Crane ID','text','Q'+(state.cranes.length+1)],['berth','Berth coverage','select','A',state.berths.map(x=>x.id)]],p=>action('add_crane',p));
$('importCsv').onclick=()=>modal('Import vessels CSV',[['csv','Paste CSV (header: id,name,length_m,draft_m,planned_min,ready_min,handling_min,priority,cargo,trucks)','textarea','id,name,length_m,draft_m,planned_min,ready_min,handling_min,priority,cargo,trucks\nS7,New vessel,160,8.4,100,100,90,2,120,6']],p=>action('import',p));
$('simulateWeather').onclick=()=>modal('Simulate weather delay',[['weather','Weather','select','Rain',['Clear','Rain','Fog','Dusk']],['delay','Arrival delay minutes','number',30]],p=>action('weather',p));
$('weather').onchange=()=>safeAction('weather',{weather:$('weather').value});
$('resetRun').onclick=()=>{if(confirm('Archive this run and start a new scenario? History is retained.'))safeAction('reset')};
async function loadHistory(){try{history=await api('history');renderHistory()}catch(e){toast(e.message,true)}}
function renderHistory(){if(!history)return;let q=$('historySearch').value.toLowerCase(),match=x=>JSON.stringify(x).toLowerCase().includes(q);$('historyContent').innerHTML='<h3>Completed vessel visits</h3><div class="table-wrap"><table><thead><tr><th>RUN</th><th>VESSEL</th><th>ARRIVAL</th><th>START</th><th>RELEASE</th><th>DURATION</th><th>CARGO</th><th>WAIT COST</th><th>TIME SAVED</th><th>EST. SAVINGS</th></tr></thead><tbody>'+history.visits.filter(match).map(v=>{let r=v.record;return '<tr><td>'+v.run+'</td><td>'+esc(r.name)+'</td><td>'+fmt(r.arrival)+'</td><td>'+fmt(r.actual_start)+'</td><td>'+fmt(r.actual_release)+'</td><td>'+r.turnaround+' min</td><td>'+r.cargo+'</td><td>'+money(r.estimated_wait_cost)+'</td><td>'+(r.saved_minutes==null?'—':r.saved_minutes+' min')+'</td><td>'+money(r.avoided_cost)+'</td></tr>'}).join('')+'</tbody></table></div>'+(history.visits.length?'':'<p>No completed visits. Approve, start, advance clock and confirm release.</p>')+'<h3>Decision history</h3>'+history.decisions.filter(match).slice(0,40).map(r=>'<div class="mini-row"><strong>'+esc(r.decision)+' · '+esc(r.record.name||r.record.ship)+'</strong><small>Run '+r.run+' · Ver '+r.version+'</small></div>').join('')+'<h3>Event audit log</h3>'+history.events.filter(match).slice(0,70).map(r=>'<div class="mini-row"><div><strong>'+esc(r.kind.replaceAll('_',' '))+'</strong><small>'+esc(JSON.stringify(r.detail))+'</small></div><small>Run '+r.run+' · '+fmt(r.clock)+' · '+esc(r.actor)+'</small></div>').join('')}
$('historySearch').oninput=renderHistory;
async function loadReport(){$('reportContent').innerHTML='<div class="panel padded">Running equivalent workload comparisons…</div>';try{report=await api('report');renderReport()}catch(e){$('reportContent').innerHTML='<p>'+esc(e.message)+'</p>'}}
function renderReport(){let a=report.results,max=Math.max(...a.map(x=>x.cost),1),pl=a.at(-1),fixed=a[0];$('reportContent').innerHTML='<div class="metric-box"><div class="panel"><small>PortLens estimated cost</small><strong>'+money(pl.cost)+'</strong><p>Estimated for planned visits</p></div><div class="panel"><small>Estimated savings vs fixed</small><strong>'+money(fixed.savings)+'</strong><p>'+ (fixed.savings==null?'Unequal completed vessels':'Same completed vessel IDs')+'</p></div><div class="panel"><small>Profit (entered inputs)</small><strong>'+money(report.profit)+'</strong><p>Revenue minus total expenses</p></div></div><div class="panel padded"><h2>Cost comparison · INR</h2>'+a.map(x=>'<div class="chart-row"><strong>'+esc(x.policy)+'</strong><div class="bar-track"><div class="bar '+(x.policy==='PortLens'?'':'baseline')+'" style="width:'+Math.max(0,x.cost/max*100)+'%"></div></div><span>'+money(x.cost)+'</span></div>').join('')+'<p>Vessel wait, idle crane and truck wait costs; no real measured savings.</p></div><div class="panel padded"><h2>Operational metrics</h2><div class="table-wrap"><table><thead><tr><th>POLICY</th><th>COMPLETED</th><th>UNFINISHED</th><th>TURNAROUND MIN</th><th>IDLE CRANE H</th><th>PEAK OVERFLOW</th><th>TRUCK-MIN</th><th>CONFLICTS</th></tr></thead><tbody>'+a.map(r=>'<tr><td>'+esc(r.policy)+'</td><td>'+r.completed.length+'</td><td>'+esc(r.unserved.join(', ')||'None')+'</td><td>'+r.turnaround+'</td><td>'+r.idle_hours+'</td><td>'+r.overflow+'</td><td>'+r.truck_minutes+'</td><td>'+r.conflicts+'</td></tr>').join('')+'</tbody></table></div><p>720-minute simulated horizon, same scenario snapshot. Unfinished vessels are excluded from averages and cost savings are suppressed for unequal completion sets.</p></div><div class="panel padded"><h2>Data provenance</h2><p>These estimates use simulated vessel calls, crane availability, gate capacity and the current cost assumptions. The browser demo does not receive live port data.</p></div>'}
$('editRates').onclick=()=>modal('Cost assumptions (INR)',[['vessel','Vessel wait cost per hour','number',state.rates.vessel],['crane','Idle crane per hour','number',state.rates.crane],['truck','Truck wait per hour','number',state.rates.truck],['revenue','Total revenue (optional)','optional',state.revenue??''],['expenses','Total expenses (optional)','optional',state.expenses??'']],p=>action('rates',p));

function saveCSV(name,rows){
 const cell=x=>{const s=String(x??'');return '"'+(typeof x==='string'&&/^[=+@\-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
 const blob=new Blob([rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('exportVisits').onclick=async()=>{
 const h=await api('history');saveCSV('PortLens-visits',[['Run','Vessel','Day','Arrival','Berth start','Release','Cargo','Turnaround min','Wait cost INR','Saved min','Estimated savings INR'],...h.visits.map(v=>[v.run,v.record.name,v.day,fmt(v.record.arrival),fmt(v.record.actual_start),fmt(v.record.actual_release),v.record.cargo,v.record.turnaround,v.record.estimated_wait_cost,v.record.saved_minutes,v.record.avoided_cost])])
};
$('export').onclick=async()=>{
 const z=await api('report');saveCSV('PortLens-run-'+state.run,[['Run','Policy','Completed','Unserved','Turnaround min','Idle hours','Peak overflow','Truck minutes','Cost INR','Savings INR','Vessel rate','Crane rate','Truck rate'],...z.results.map(r=>[state.run,r.policy,r.completed.length,r.unserved.join(', '),r.turnaround,r.idle_hours,r.overflow,r.truck_minutes,r.cost,r.savings,z.rates.vessel,z.rates.crane,z.rates.truck])])
};
function modal(title,fields,fn){pause();$('modalTitle').textContent=title;$('modalError').textContent='';$('modalFields').innerHTML=fields.map(([k,l,t,v,opts])=>'<label>'+esc(l)+(t==='select'?'<select name="'+k+'">'+opts.map(o=>'<option '+(o===v?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>':t==='textarea'?'<textarea name="'+k+'" required>'+esc(v)+'</textarea>':'<input name="'+k+'" type="'+(['number','optional'].includes(t)?'number':'text')+'" step="any" value="'+esc(v)+'" '+(t==='optional'?'':'required')+'>')+'</label>').join('');$('modal').showModal();$('modalForm').onsubmit=async e=>{e.preventDefault();let f=new FormData($('modalForm')),p={};for(let [k,l,t] of fields)p[k]=t==='number'?Number(f.get(k)):t==='optional'?(f.get(k)===''?null:Number(f.get(k))):f.get(k);let btn=$('modalForm').querySelector('button[type=submit]');btn.disabled=true;try{await fn(p);$('modal').close()}catch(e){$('modalError').textContent=e.message}finally{btn.disabled=false}}}
$('closeModal').onclick=()=>$('modal').close();
for(const [title,icon,act] of [
 ['Rotate left','↶',()=>scene?.rotate(-Math.PI/6)],
 ['Rotate right','↷',()=>scene?.rotate(Math.PI/6)],
 ['Toggle markers','◉',()=>$('labels').classList.toggle('muted')]
]){
 const button=document.createElement('button');button.title=title;button.setAttribute('aria-label',title);button.textContent=icon;button.onclick=act;$('sceneZoom').append(button)
}
function setView(v){view=v;scene?.view(v);$('viewName').textContent=v.toUpperCase();document.querySelectorAll('#sceneNav button').forEach(b=>b.classList.toggle('active',b.dataset.view===v))}
document.querySelectorAll('#sceneNav button').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('zoomIn').onclick=()=>scene?.zoom(.85);$('zoomOut').onclick=()=>scene?.zoom(1.15);$('resetCamera').onclick=()=>{scene?.reset();setView('approach')};let lastWheel=0;$('viewport').addEventListener('wheel',e=>{if(!scene||$('scene').hidden||view==='approach'&&e.deltaY<0||view==='yard'&&e.deltaY>0)return;e.preventDefault();if(Date.now()-lastWheel<360)return;lastWheel=Date.now();let vs=['approach','harbour','quay','yard'];setView(vs[Math.max(0,Math.min(3,vs.indexOf(view)+(e.deltaY>0?1:-1)))])},{passive:false});

import {animate} from './quay.js'
let tick=0,gen=0,mode='Aerial',isPreview=false,starting=false
const live=()=>state.bookings.filter(r=>['approved','turnover','active'].includes(r.status))
const planRows=()=>[...live(),...proposal.rows].sort((a,b)=>a.start-b.start)
const calls=id=>state.ships.find(v=>v.id===id)
const progress=b=>b.moved!=null?b.moved/b.cargo:Math.min(1,Math.max(0,((b.paused?b.pauseTime:state.clock)-b.start-(b.interruption||0))/Math.max(1,b.end-b.start-(b.interruption||0))))
async function api(path,data,quiet=false){
 if(at>=0){if(path==='action'||path==='trial')throw Error('Exit replay first.');return frames[at][path]}
 const role=$('role').value
 const url='/api/terminal?q='+path+(quiet&&state?'&since='+state.run+'-'+state.version:'')
 if(trainingMode&&!trainingPair)throw Error('Choose a training profile.')
 const headers=trainingMode?{'X-PortLens-Practice':trainingPair}:{}
 if(data)Object.assign(headers,{'Content-Type':'application/json','X-PortLens':'1'})
 const r=await fetch(url,{cache:'no-store',headers,...(data?{method:'POST',body:JSON.stringify({...data,role,run:state.run})}:{})})
 const a=await r.json()
 if(!r.ok){if(r.status===409){$('modal').close();setTimeout(refresh,200)}throw Error(a.error||'Unable to save changes.')}
 if(a.state){isPreview=a.preview;a.role=role}
 return a
}
function applyResult(r){
 state=r.state;proposal=r.proposal;role=r.role;renderAll()
 if(current==='history')loadHistory();if(current==='reports')loadReport()
}
async function refresh(silent=false){
 if(loading)return
 const n=++gen
 try{let r=await api('state',null,silent===true);if(n!==gen)return
 $('fault').hidden=true;if(!r.unchanged)applyResult(r)
 }catch(e){$('fault').hidden=false;pause();toast(e.message,true)}
}
async function action(action,p={}){
 if(loading)return
 loading=true;gen++
 try{
 const a=await api('action',{action,version:state.version,...p})
 applyResult(a);$('fault').hidden=true
 if(action==='start'){pause();open('overview');$('focus').value=live().find(r=>r.ship===p.ship).berth;home();camera('Quay')}
 if(action==='release'){pause();camera('Aerial');open('history')}
 if(action==='reset'){selected='';pause();$('focus').value='A';open('overview');camera('Aerial')}
 if(['add_ship','import'].includes(action)){filter='';selected='';open('vessels')}
 if(action==='advance'&&(state.clock>=900||live().some(r=>r.status==='turnover'&&state.clock>=r.release)))pause()
 if(!tick)toast(({approve:'Slot approved. Start unloading before the deadline.',release:'Visit saved to history',start:'Unloading started',reset:'New shift opened',advance:'Simulation clock updated'})[action]||'Saved to shift')
 return true
 }catch(e){pause();toast(e.message,true);throw e}finally{loading=false}
}
function pause(){clearInterval(tick);tick=0;$('play').textContent='▶';$('play').setAttribute('aria-label','Run clock')}
$('play').onclick=()=>{
 if(tick)return pause()
 if(!state)return
 if(at>=0&&at===frames?.length-1)showStep(0)
 $('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause clock')
 tick=setInterval(()=>{if(loading||document.hidden)return
 if(at>=0){if(at+1>=frames.length)pause();else showStep(at+1)}
 else if(manager()&&state.clock<900)safeAction('advance',{clock:Math.min(900,state.clock+5)})
 else pause()
 },at>=0?5500:2000)
}
$('role').onchange=async()=>{pause();lockVault();await refresh();open(({driver:'fleet',gate:'fleet',operator:'resources',maintenance:'resources'})[role]||'overview')}
$('quick').onclick=()=>$('addVessel').click()
$('plus').onclick=()=>{pause();safeAction('advance',{clock:Math.min(900,state.clock+5)})}
$('time').onclick=()=>$('setClock').click()
$('retry').onclick=$('refresh').onclick=()=>refresh()
$('expand').onclick=()=>{$('port').classList.toggle('enlarged')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('port').classList.remove('enlarged');if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();$('command').focus()}})
$('focus').onchange=()=>{home()}
async function camera(k){
 mode=k
 if(mode==='3D'&&!scene){
  if(starting)return
  starting=true
  try{
   const {createScene}=await import('/scene.js')
   scene=await createScene(inspect,()=>open('resources'));scene.update(state);setView('harbour')
  }catch(e){if(mode==='3D'){mode='Quay';toast('WebGL unavailable. Showing the animated quay instead.')}}
  starting=false
 }
 $('air').hidden=mode!=='Aerial';$('bay').hidden=$('focus').hidden=mode!=='Quay'
 $('scene').hidden=$('labels').hidden=$('three').hidden=mode!=='3D'
 document.querySelectorAll('[data-cam]').forEach(b=>b.classList.toggle('sel',b.dataset.cam===mode))
}
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>camera(b.dataset.cam))
$('pc').onclick=()=>{const v=state.ships.find(v=>v.berth==='C');v?inspect(v.id):open('resources')}
$('pb').onclick=()=>open('resources')
$('pa').onclick=()=>{$('focus').value='A';home();camera('Quay')}
$('hours').onchange=chart
function chart(){
 const hours=Number($('hours').value),width=60*hours,base=Math.min(900-width,Math.floor(state.clock/60)*60),left=t=>(t-base)*100/width
 const rows=[...planRows(),...state.bookings.filter(r=>r.status==='completed')]
 $('chart').innerHTML='<div class="axis"><span>IST</span><div>'+Array.from({length:7},(_,i)=>'<small style="left:'+100*i/6+'%">'+fmt(base+i*width/6)+'</small>').join('')+'</div></div>'+state.berths.map(b=>{
  const hold=state.ships.find(v=>v.status==='damage_hold'&&v.berth===b.id),down=!state.cranes.some(c=>c.berth===b.id&&c.status==='ready')
  return '<div class="lane"><b>Berth '+b.id+'</b><div class="track">'+(hold||down?'<button class="closed" data-jump="'+(hold?'vessels':'resources')+'">'+(hold?esc(hold.name)+' · Inspection hold':'Crane unavailable')+'</button>':'')+
   rows.filter(r=>r.berth===b.id&&r.start<base+width&&(r.actual_release??r.release)>base).map(r=>'<button data-jump="'+(r.status==='completed'?'history':'planner')+'" class="slot '+(r.ship==='S1'?'protected':'')+'" title="'+esc(r.name)+' '+fmt(r.start)+' – '+fmt(r.actual_release??r.release)+'" style="left:'+Math.max(0,left(r.start))+'%;width:'+(Math.min(100,left(r.actual_release??r.release))-Math.max(0,left(r.start)))+'%">'+esc(r.name)+' <small>'+fmt(r.start)+'</small></button>').join('')+'<i style="left:'+left(state.clock)+'%"></i></div></div>'
 }).join('')
 $('chart').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter='';open(b.dataset.jump)})
}
function resume(id){modal('Confirm inspection clearance',[['reason','Clearance details','text','Equipment and vessel checked']],p=>action('resume',{ship:id,...p}))}
function home(){
 $('lastUpdate').textContent=at>=0?'Recorded walkthrough':trainingMode?'Practice shift':isPreview?'Preview database':state.version===1&&state.run===1?'New shift · Cloud ready':'Saved to cloud'
 $('quick').disabled=$('time').disabled=$('plus').disabled=!manager();$('play').disabled=!manager()&&at<0
 $('air').className='air '+state.weather
 const all=live(),a=all.find(r=>r.berth==='A'),c=state.ships.find(v=>v.berth==='C'),qb=state.cranes.find(c=>c.id==='QB')
 function pin(id,text,cl){$(id).className='pin '+cl;$(id).querySelector('small').textContent=text}
 pin('pa',a?a.name+' · '+(a.paused?'paused':a.status):'Available',a?.paused?'red':'')
 pin('inbound',fmt(calls('S1').ready_min)+' · '+calls('S1').status,'yellow');$('inbound').hidden=calls('S1').status==='completed';pin('pc',c?.status==='damage_hold'?'Inspection hold':c?.name||'Available',c?.status==='damage_hold'?'red':'')
 pin('pb',qb.status,qb.status==='ready'?'':'yellow')
 const b=all.find(r=>r.berth===$('focus').value)
 $('readout').textContent=b?b.name+' · '+(b.paused||b.inspection?'On hold':b.status==='active'?Math.floor(progress(b)*b.cargo)+' / '+b.cargo+' containers':b.status):state.ships.some(v=>v.berth===$('focus').value)?'Inspection hold':'Awaiting assignment'
 const count=state.ships.filter(v=>v.status!=='completed').length,free=state.cranes.filter(c=>c.status==='ready'&&!all.some(r=>r.crane===c.id&&r.status==='active')).length
 const icons=['M2 12l10-4 10 4-3 7-7 2-7-2z M6 10V5h12v5M12 5V2M12 9v8','M12 7v14M7 11h10M3 14c0 9 18 9 18 0M3 14l-2 3M21 14l2 3M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M2 6h20v12H2z M6 9v6M10 9v6M14 9v6M18 9v6','M2 5h13v12H8M4 17H2V5M15 9h4l3 5v3h-2M15 17h1M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0']
 $('numbers').innerHTML=[[count,'Vessels','vessels'],[state.berths.filter(b=>b.status!=='open').length+' / 3','Berths occupied','planner'],[free+' / '+state.cranes.length,'Cranes free','resources'],[all.reduce((n,r)=>n+r.gate.reduce((m,g)=>m+(g.time>=state.clock?g.count:0),0),0),'Trucks booked','fleet']].map(([n,l,k],i)=>'<button data-to="'+k+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg><span><b>'+n+'</b><small>'+l+'</small></span></button>').join('')
 $('numbers').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter='';open(b.dataset.to)})
 const issues=state.incidents.filter(i=>!i.acknowledged);$('count').textContent=issues.length
 $('alerts').innerHTML=issues.slice(-3).reverse().map(i=>'<button class="event"><i class="'+(i.severity==='red'?'hot':'')+'">!</i><div><b>'+esc(calls(i.ship)?.name||(i.crane?'Crane '+i.crane:'Terminal'))+' · '+esc(i.kind.replaceAll('_',' '))+'</b><small>'+esc(i.reason)+'</small></div></button>').join('')||'<p>No pending incidents.</p>'
 $('alerts').querySelectorAll('button').forEach(b=>b.onclick=()=>open('incidents'))
 chart();recommend()
}
function recommend(){
 const all=live(),s=state,r=all.find(r=>r.inspection||r.paused)||all.find(r=>r.status==='turnover'&&r.release<=s.clock)||all.find(r=>r.status==='approved'&&r.start<=s.clock)||all[0]||proposal.rows[0]
 if(!r){$('move').innerHTML='<h2>No available slot</h2><p>Review blocked vessels and resource availability.</p><button id="solve">Open planner</button>';$('solve').onclick=()=>open('planner');return}
 const hold=r.paused||r.inspection,work=r.status==='active',turn=r.status==='turnover',ap=r.status==='approved',target=work?r.end:turn?r.release:r.start,delta=r.latest-s.clock
 const window=r.ship==='S2'&&r.berth==='A'&&r.release<=s.protected.S1
 const intro=hold?'Verify vessel and crane clearance before continuing.':work?'Transferring cargo. Run the clock or advance to the end of handling.':turn?'Cargo complete. Release the berth after the turnover check.':window?'Use the gap before Aruna arrives at '+fmt(s.protected.S1)+'. Start by '+fmt(r.latest)+' to keep its berth clear.':'This slot fits vessel size, crane readiness and truck limits. Start by '+fmt(r.latest)+'.'
 const text=!manager()?'View schedule':hold?'Review interruption':!r.status?'Review berth plan':s.clock<target?'Advance to '+fmt(target):turn?'Release berth':'Start unloading'
 $('move').innerHTML='<div class="barhead"><span class="eyebrow">'+(hold?'Interruption':work||turn?'Current operation':ap?'Approved call':'Recommended move')+'</span>'+(delta<=30&&!work&&!turn?'<b class="deadline">'+delta+' min left</b>':status(hold?'paused':r.status||'proposed'))+'</div><h2>'+esc(r.name)+' <span>→</span> Berth '+r.berth+'</h2><p>'+intro+'</p>'+(work||turn?'<div class="progress">'+Math.floor(progress(r)*r.cargo)+' / '+r.cargo+' containers <progress max="1" value="'+progress(r)+'"></progress></div>':'')+
 '<div class="facts"><span>Handling</span><b>'+fmt(r.start)+' – '+fmt(r.end)+'</b><span>Berth release</span><b>'+fmt(r.release)+' IST</b><span>Resources</span><b>'+esc(r.crane)+' · '+calls(r.ship).trucks+' trucks</b></div><div class="inline"><button class="primary" id="decide">'+text+'</button><button id="more">Details</button></div>'
 $('more').onclick=()=>open('planner')
 $('decide').onclick=()=>{
 pause()
 if(!manager())return open('planner')
 if(hold)return resume(r.ship)
 if(!r.status){
  modal('Approve '+r.name+' at Berth '+r.berth,[],()=>action('approve',{ship:r.ship,berth:r.berth,crane:r.crane}))
  $('modalFields').innerHTML='<p>Crane '+esc(r.crane)+' · '+fmt(r.start)+' to '+fmt(r.end)+'<br>Latest start '+fmt(r.latest)+' · Release '+fmt(r.release)+'</p><h3>Truck appointments</h3>'+r.gate.map(g=>'<p>'+g.count+' trucks at '+fmt(g.time)+'</p>').join('')+'<p>After approval, select Start unloading to begin the visit.</p>'
  return
 }
 if(s.clock<target)return safeAction('advance',{clock:target})
 safeAction(turn?'release':'start',{ship:r.ship})
 }
}
animate($('quay'),()=>state,()=>$('focus').value,progress)

setInterval(()=>{if(state&&at<0&&!loading&&!tick&&!document.hidden&&!$('modal').open)refresh(true)},5000)

let selected='', introTimer, trial=null
function enter(){
 clearTimeout(introTimer)
 $('intro').classList.add('fade')
 $('app').inert=false
 setTimeout(()=>{if($('intro').classList.contains('fade'))$('intro').hidden=true},680)
}
function entrance(){
 $('app').inert=true
 $('intro').hidden=false
 $('intro').classList.remove('fade')
 introTimer=setTimeout(enter,3700)
}
async function boot(){
 $('enter').onclick=enter
 $('reIntro').onclick=entrance
 $('menu').onclick=()=>document.body.classList.toggle('menuOpen')
 document.addEventListener('click',e=>{
   if(!e.target.closest('.portnav,#menu'))document.body.classList.remove('menuOpen')
   const id=e.target.closest('[data-inspect]')?.dataset.inspect
   if(id)inspect(id)
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(!trainingMode||state)){enter();document.body.classList.remove('menuOpen')}})
 $('inbound').onclick=()=>inspect('S1')
 $('printReport').onclick=()=>window.print()
 const link=document.createElement('a')
 link.className='trainlink';link.href='/?demo=1';link.textContent=trainingMode?'Switch demo login':'Demo login'
 document.querySelector('.station').append(link)
 const bar=document.querySelector('.demoLabel')
 bar.replaceWith(link.cloneNode(true))
 if(trainingMode){
  $('intro').hidden=true;$('app').inert=true
  practiceLogin(async(duty,pair)=>{
   trainingPair=pair
   $('role').value=duty;$('role').disabled=true
   const result=await api('state')
   applyResult(result);$('app').inert=false
   open(({operator:'resources',driver:'fleet',gate:'fleet',maintenance:'resources'})[duty]||'overview')
   sparkle()
  })
  return
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('intro').hidden=true
 else entrance()
 sparkle()
 await refresh()
}
function sparkle(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const canvas=$('glints'),ctx=canvas.getContext('2d')
 let last=0
 function draw(t){
 requestAnimationFrame(draw)
 if(!canvas.clientWidth||t-last<50)return
 last=t
 let w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h)
 const width=Math.max(w,h*2.15),height=width/2.15
 ctx.save();ctx.translate((w-width)/2,(h-height)*.51)
 for(let i=0;i<350;i++){
  let u=i*.618%1,y=.445+.55*(i*.4763%1)
  if(u>.38+(y-.45)*1.12||(u>.07&&u<.30&&y<.78))continue
  ctx.fillStyle='rgba(255,222,168,'+Math.max(0,.21*Math.sin(i*25+t*.002))+')'
  ctx.fillRect(u*width+Math.sin(t*.001+i)*4,y*height+Math.sin(t*.0012+i*5),3+i%10,1.15)
 }
 ctx.restore()
 }
 requestAnimationFrame(draw)
}
function inspect(id){if(!calls(id))return;selected=id;filter=id;open('vessels')}
function showShip(){
 const v=calls(selected), el=$('shipInfo')
 el.innerHTML=''
 if(!v)return
 const r=state.bookings.find(b=>b.ship===v.id&&['active','turnover','completed'].includes(b.status))
 const wait=Math.max(0,(r?.start??state.clock)-v.ready_min)
 const eta=Math.max(0,v.ready_min-state.clock)
 const speed=eta>0?12:0
 const fuelRate=Number(localStorage.getItem('plFuel')||120)
 const details=[['ETA / ready',fmt(v.ready_min)+' IST'],['Speed',speed+' kn'],['Approach remaining',(eta*speed/60).toFixed(1)+' nm'],['Waiting',wait+' min'],['Idle fuel',Math.round(fuelRate*wait/60)+' kg'],['Wait cost',money(wait*state.rates.vessel/60)],['Cargo',v.cargo+' boxes'],['Berth',r?.berth||v.berth||'Unassigned'],['Priority','P'+v.priority]]
 el.innerHTML=`<div class="cardGrid"><img alt="Illustrative container ship" src="/assets/night.webp"><div><h2>${esc(v.name)} · ${status(v.status)}</h2><div class="details">${details.map(([l,a])=>`<div><small>${l}</small><b>${esc(a)}</b></div>`).join('')}</div><small>Estimates assume 12 kn inbound and ${fuelRate} kg/h at anchor. No GPS feed.</small><div class="actions"><button id="orbit" class="primary" ${v.status==='completed'?'disabled':''}>360° view</button><button id="fuel">Fuel assumption</button><button id="planOne">Review plan</button><button id="backList">All vessels</button></div></div></div>`
 $('orbit').onclick=async()=>{open('overview');$('port').classList.add('enlarged');await camera('3D');scene?.focus(idOf(v))}
 function idOf(v){return v.id}
 $('backList').onclick=()=>{filter='';open('vessels')}
 $('planOne').onclick=()=>open('planner')
 $('fuel').onclick=()=>modal('Estimated fuel use',[['kg','Idle kg per hour','number',fuelRate]],async p=>{if(!(p.kg>0&&p.kg<=5000))throw Error('Choose 1–5,000 kg per hour.');localStorage.setItem('plFuel',String(p.kg));showShip()})
}
function extras(){
 $('badge').textContent=({manager:'PM',gate:'GO',operator:'CO',driver:'TD',maintenance:'MT',viewer:'V'})[role]
 $('bell').classList.toggle('hot',state.incidents.some(i=>!i.acknowledged))
 $('nextCalls').innerHTML=planRows().slice(0,3).map(r=>`<button class="call" data-inspect="${esc(r.ship)}"><small>${fmt(r.start)}</small><b>${esc(r.name)}</b><span>Berth ${esc(r.berth)}</span></button>`).join('')||'<p>No open calls</p>'
 $('uploadBtn').disabled=$('trial').disabled=$('feed').disabled=$('addTruck').disabled=!manager()
 $('gateEdit').disabled=!['manager','gate'].includes(role)
 document.querySelectorAll('[data-crane]').forEach(b=>b.disabled=!['manager','operator','maintenance'].includes(role))
 $('modeTitle').textContent=manager()?'':$('role').selectedOptions[0].text+' · Demo'
 $('repairs').innerHTML='<h2>Equipment log</h2>'+state.cranes.map(c=>{
 const b=live().find(b=>b.crane===c.id&&b.status==='active')
 return `<div class="rowline"><strong>${esc(c.id)}</strong>${status(c.status)}<span>${esc(c.note||'')} ${c.repairDue?' · Repair ETA '+fmt(c.repairDue):''}</span>${b?`<span>${esc(b.name)} · ${Math.round(progress(b)*b.cargo)} / ${b.cargo} boxes</span><button data-moved="${esc(b.ship)}" ${b.paused||!['manager','operator'].includes(role)?'disabled':''}>Report progress</button>`:''}</div>`
 }).join('')
 $('repairs').querySelectorAll('[data-moved]').forEach(b=>b.onclick=()=>modal('Report unloading progress',[['count','Total containers unloaded','number',live().find(r=>r.ship===b.dataset.moved)?.moved||0]],p=>action('moved',{ship:b.dataset.moved,...p})))
 renderFleet()
 const prev=$('privateVessel').value
 $('privateVessel').innerHTML=state.ships.map(v=>`<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('')
 if(calls(prev))$('privateVessel').value=prev
 $('vault').hidden=trainingMode||!manager()
 if(trial&&trial.version!==state.version){$('result').textContent='Shift changed. Run the scenario again.';trial=null}
}
function renderFleet(){
 const list=state.fleet||[]
 const commands={'available':['Assign','assign','manager'],'assigned':['Gate in','entry','gate'],'at gate':['Pick up','collect','driver'],'in transit':['Gate out','exit','gate'],'outbound':['Delivered','deliver','driver'],'delivered':['Reassign','assign','manager']}
 $('truckBoard').innerHTML=`<h2>${list.length} trucks · ${list.filter(t=>t.status==='at gate').length} at gate</h2><p>Assign trucks after unloading starts. Gate entry opens at the scheduled pickup time.</p>`+list.map(t=>{
 const [label,act,team]=commands[t.status]
 return `<div class="rowline"><strong>${esc(t.id)}</strong>${status(t.status)}<span>${t.ship?esc(calls(t.ship)?.name)+' · Berth '+esc(t.berth)+' → Gate 1 · '+fmt(t.slot):'Ready for pickup assignment'}</span><button data-truck="${esc(t.id)}" data-step="${act}" ${manager()||role===team?'':'disabled'}>${label}</button></div>`
 }).join('')
 $('truckBoard').querySelectorAll('[data-truck]').forEach(el=>el.onclick=()=>{
  const id=el.dataset.truck, step=el.dataset.step
  if(step!=='assign')return safeAction(step,{id})
  const jobs=state.bookings.filter(b=>['active','turnover','completed'].includes(b.status)&&!b.paused&&!b.inspection&&(b.dispatched||0)<calls(b.ship).trucks)
  if(!jobs.length)return toast('Start unloading a scheduled vessel with available truck slots first.')
  const options=jobs.map(b=>b.name+' · '+b.ship+' · Berth '+b.berth)
  modal('Assign '+id,[['call','Vessel','select',options[0],options]],p=>action('assign',{id,ship:jobs[options.indexOf(p.call)].ship}))
 })
}
$('addTruck').onclick=()=>modal('Add truck',[['id','Truck ID','text','TR-'+(101+state.fleet.length)]],p=>action('add_truck',p))
function targets(){
 const k=$('kind').value, amount=$('amount')
 $('target').innerHTML=(k==='crane'?state.cranes:state.ships.filter(v=>['waiting','approved','inbound','delayed'].includes(v.status))).map(v=>`<option value="${esc(v.id)}">${esc(v.name||v.id)}</option>`).join('')
 $('target').hidden=k==='gate'
 amount.hidden=$('amountLabel').hidden=k==='crane'||k==='urgent'
 $('amountLabel').textContent=k==='gate'?'Trucks per 15 min':'Delay in minutes'
 amount.max=k==='gate'?30:120;amount.value=k==='gate'?2:30
 clearTrial()
}
function clearTrial(){trial=null;$('result').innerHTML=''}
$('kind').onchange=targets
$('whatif').oninput=clearTrial
$('feed').onclick=()=>{targets();if(!$('target').options.length)return toast('No outstanding arrivals.');$('kind').value='delay';targets();$('amount').value=15;$('whatif').requestSubmit()}
$('whatif').onsubmit=async e=>{
 e.preventDefault();pause()
 const id=$('target').value,n=Number($('amount').value),v=calls(id)
 const choice=({delay:{action:'delay',ship:id,ready_min:Math.max(state.clock,v?.ready_min||0)+n,reason:'Simulated terminal feed'},crane:{action:'crane_status',crane:id,status:'damaged',reason:'Simulated outage'},urgent:{action:'edit_plan',ship:id,handling_min:v?.handling_min,priority:1},gate:{action:'gate',capacity:n,internal_wait:state.gate.internal_wait}})[$('kind').value]
 try{
  const r=await api('trial',{...choice,version:state.version})
  trial=r
  const cell=(label,a,b)=>`<div class="mini-row"><span>${label}</span><b>${a} → ${b}</b></div>`
  $('result').innerHTML=`<h3>Shift forecast · current → simulated</h3>${cell('Estimated cost',money(r.before.cost),money(r.after.cost))}${cell('Mean turnaround',r.before.turnaround+' min',r.after.turnaround+' min')}${cell('Unserved',r.before.unserved.length,r.after.unserved.length)}<p>${r.rows.map(b=>esc(b.name)+' at '+fmt(b.start)+' · '+b.berth).join(' / ')||'No new slots'}</p><small>Cost and time compare all schedulable calls from shift start. Check for different sets of completed calls.</small><div class="actions"><button id="commitTrial" class="primary">Apply event to shift</button><button id="discard">Discard</button></div>`
  $('discard').onclick=clearTrial
  $('commitTrial').onclick=async()=>{if(r.version!==state.version)return clearTrial();try{await action(choice.action,choice);clearTrial();open('planner')}catch{}}
 }catch(e){toast(e.message,true)}
}


function lockVault(){
 $('key').value=$('rotate').value=$('note').value=''
 $('privateVessel').disabled=false
 $('sensitive').hidden=true
 $('lockState').textContent='Locked'
 clearTimeout(lockTimer)
 vaultKey=null
}
let vaultKey=null,lockTimer
const enc=new TextEncoder()
const noteKey=()=>'pl-v3-note:'+state.run+':'+$('privateVessel').value
const to64=x=>btoa(String.fromCharCode(...new Uint8Array(x)))
const from64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0))
async function derive(pin,salt){
 if(pin.length<12)throw Error('Use at least 12 characters.')
 const base=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
$('lock').onclick=lockVault
$('privateVessel').onchange=lockVault
document.addEventListener('visibilitychange',()=>{if(document.hidden)lockVault()})
$('unlock').onclick=async()=>{
 const id=noteKey()
 if(!manager())return
 try{
 const old=JSON.parse(localStorage.getItem(id)||'null')
 const salt=old?from64(old.salt):crypto.getRandomValues(new Uint8Array(16))
 const pin=$('key').value
 $('key').value=''
 const key=await derive(pin,salt)
 const data=old?new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(old.iv),additionalData:enc.encode(id)},key,from64(old.data))):''
 if(document.hidden||id!==noteKey()||!manager()||current!=='settings')return
 vaultKey={id,key,salt}
 $('note').value=data
 $('privateVessel').disabled=true
 $('sensitive').hidden=false
 $('lockState').textContent='Unlocked for two minutes. Save before leaving this view.'
 clearTimeout(lockTimer);lockTimer=setTimeout(lockVault,120000)
 }catch{lockVault();toast('Unable to open note. Check the vessel and passphrase.',true)}
}
$('encrypt').onclick=async()=>{
 try{
 let {key,salt,id}=vaultKey
 if($('rotate').value){salt=crypto.getRandomValues(new Uint8Array(16));key=await derive($('rotate').value,salt)}
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},key,enc.encode($('note').value))
 if(vaultKey?.id!==id||id!==noteKey())return
 localStorage.setItem(id,JSON.stringify({salt:to64(salt),iv:to64(iv),data:to64(data)}))
 lockVault();toast('Encrypted note saved on this device.')
 }catch{toast('Could not save. Check your new passphrase and browser storage.',true)}
}
$('uploadBtn').onclick=()=>$('fileInput').click()
$('fileInput').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>500000)throw Error('Use a file smaller than 500 KB.')
  let csv
  if(file.name.toLowerCase().endsWith('.xlsx')){
   const {unzipSync,strFromU8}=await import('./dependencies/fflate.js')
   const files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>/^xl\/(worksheets\/sheet1|sharedStrings)\.xml$/.test(f.name)&&f.originalSize<=1000000})
   const parse=p=>new DOMParser().parseFromString(strFromU8(files[p]),'application/xml')
   const shared='xl/sharedStrings.xml'
   const strings=files[shared]?[...parse(shared).querySelectorAll('si')].map(t=>t.textContent):[]
   csv=[...parse('xl/worksheets/sheet1.xml').querySelectorAll('row')].map(row=>{
    const cells=[]
    for(const c of row.querySelectorAll('c')){
     const index=c.getAttribute('r')?.match(/^([A-J])\d+$/)?.[1]
     if(!index)throw Error('Use ten columns, A to J, on the first worksheet.')
     const data=c.querySelector('v,is')?.textContent||''
     cells[index.charCodeAt(0)-65]=c.getAttribute('t')==='s'?strings[+data]:data
    }
    return cells.join(',')
   }).filter(l=>l.replaceAll(',','').trim()).join('\n')
  }else csv=await file.text()
  $('importCsv').click()
  $('modalFields').querySelector('textarea').value=csv
 }catch(e){toast('Check the workbook or export it as CSV. '+e.message,true)}
}
camera('Aerial');boot()

