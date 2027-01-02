import {practiceRole} from '../../../public/practice.js'
import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../../chatgpt-auth'
import {apply,newRun,plan,report} from '../../../core/sim'
export const dynamic='force-dynamic'
const json=(d,status=200)=>Response.json(d,{status,headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff'}})
const conflict=()=>json({error:'Another tab updated this shift. Refresh and review the changed plan.'},409)
async function api(req){
 const user=await getChatGPTUser()
 const identity=user?.userId||(import.meta.env.DEV?'local-preview':null)
 if(!identity)return json({error:'Sign in to your private account.'},401)
 const training=req.headers.get('x-portlens-practice')
 const duty=training===null?null:practiceRole(training)
 if(training!==null&&!duty)return json({error:'Unknown training profile.'},403)
 // This namespace cannot address the signed-in account's normal shift.
 const owner=duty?'training-v1:'+identity:identity
 const db=env.DB,url=new URL(req.url),path=url.searchParams.get('q')
 if(req.method==='GET'&&path==='history'){
  const rows=(await db.prepare('SELECT data FROM ledger WHERE owner=? ORDER BY run DESC,rev DESC LIMIT 300').bind(owner).all()).results.map(r=>JSON.parse(r.data))
  const visits=(await db.prepare("SELECT data FROM ledger WHERE owner=? AND kind='release' ORDER BY run DESC,rev DESC LIMIT 500").bind(owner).all()).results.map(r=>JSON.parse(r.data).visit)
  return json({visits,events:rows.map(o=>o.event),decisions:rows.flatMap(o=>o.decision?[o.decision]:[])})
 }
 const row=await db.prepare('SELECT data FROM runs WHERE owner=? ORDER BY run DESC LIMIT 1').bind(owner).first()
 let s=row?JSON.parse(row.data):newRun()
 if(req.method==='GET'){
  if(path==='report')return json(report(s))
  if(url.searchParams.get('since')===s.run+'-'+s.version)return json({unchanged:true})
 }else{
  if(req.headers.get('sec-fetch-site')==='cross-site'||req.headers.get('x-portlens')!=='1'||!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Submit changes from the dashboard.'},403)
  if(Number(req.headers.get('content-length'))>14500)return json({error:'Size limit exceeded.'},413)
  let next,action
  try{
   const raw=await req.text();if(raw.length>13500)throw Error('Limit imports to 25 calls.')
   const {role,run,...p}=JSON.parse(raw)
   if(run!==s.run||p.version!==s.version)return conflict()
   if(duty&&role!==duty)return json({error:'Select a different training profile.'},403)
   action=p.action;next=apply(s,p,duty||role)
   if(path==='trial'){
     if(!['gate','crane_status','delay','edit_plan'].includes(action))return json({error:'Unknown scenario.'},400)
     return json({before:report(s).results[2],after:report(next.state).results[2],rows:plan(next.state).rows,version:s.version})
   }
  }catch(e){return json({error:e instanceof TypeError?'Check the selected call or equipment.':e.message},400)}
  const {state:n,ledger}=next,body=JSON.stringify(n)
  const persist=!row
   ?db.prepare('INSERT INTO runs(owner,run,rev,data) SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM runs WHERE owner=?)').bind(owner,n.run,n.version,body,owner)
   :n.run!==s.run
   ?db.prepare('INSERT INTO runs(owner,run,rev,data) SELECT ?,?,?,? FROM runs WHERE owner=? AND run=? AND rev=?').bind(owner,n.run,n.version,body,owner,s.run,s.version)
   :db.prepare('UPDATE runs SET data=?,rev=? WHERE owner=? AND run=? AND rev=? AND NOT EXISTS(SELECT 1 FROM runs WHERE owner=? AND run>?)').bind(body,n.version,owner,s.run,s.version,owner,s.run)
  const record=db.prepare('INSERT INTO ledger(owner,run,rev,kind,data) SELECT ?,?,?,?,? WHERE changes()=1').bind(owner,n.run,n.version,action,JSON.stringify(ledger))
  let result
  try{result=await db.batch([persist,record])}catch(e){if(String(e).includes('UNIQUE'))return conflict();throw e}
  if(result[0].meta.changes!==1)return conflict()
  s=n
 }
 return json({state:s,proposal:plan(s),preview:!user})
}
async function handle(req){try{return await api(req)}catch(e){if(import.meta.env.DEV)console.error(e.message);return json({error:'Cloud storage unavailable. Refresh to reconnect.'},503)}}
export {handle as GET,handle as POST}

