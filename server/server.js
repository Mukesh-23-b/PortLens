import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const app=express(); app.use(helmet({crossOriginResourcePolicy:false})); app.use(cors({origin:true,credentials:true})); app.use(express.json({limit:'2mb'}));
const secret=process.env.PORTLENS_JWT_SECRET||'isolated-synthetic-demo-secret-change-me';
const dbPath=new URL('./db.json',import.meta.url); let db={users:[{id:'u1',email:'manager@portlens.demo',passwordHash:bcrypt.hashSync('demo123',8),role:'port-manager'}],vessels:[],approvals:[],audits:[],incidents:[]};
try{db=JSON.parse(fs.readFileSync(dbPath,'utf8'))}catch{}
if(!db.users?.some(u=>u.email==='manager@portlens.demo')){db.users=[{id:'u1',email:'manager@portlens.demo',passwordHash:bcrypt.hashSync('demo123',8),role:'port-manager'}]}
const save=()=>fs.writeFileSync(dbPath,JSON.stringify(db,null,2));
const auth=(req,res,next)=>{const h=req.headers.authorization; if(!h)return res.status(401).json({error:'Authentication required'}); try{req.user=jwt.verify(h.replace('Bearer ',''),secret);next()}catch{res.status(401).json({error:'Invalid session'})}};
const requireManager=(req,res,next)=>req.user?.role==='port-manager'||req.user?.role==='administrator'?next():res.status(403).json({error:'Port manager authorization required'});
app.get('/api/health',(_,res)=>res.json({status:'ok',source:'synthetic-local-terminal',time:new Date().toISOString()}));
app.post('/api/auth/login',(req,res)=>{const {email,password}=req.body||{};const u=db.users.find(x=>x.email===email);if(!u||!bcrypt.compareSync(password||'',u.passwordHash))return res.status(401).json({error:'Invalid credentials'});const token=jwt.sign({sub:u.id,email:u.email,role:u.role},secret,{expiresIn:'8h'});res.json({token,user:{email:u.email,role:u.role}})});
app.get('/api/snapshot',auth,(req,res)=>res.json({terminal:'Bhimavaram Demo Terminal',timezone:'Asia/Kolkata',source:'simulation',freshness:new Date().toISOString(),snapshotVersion:3,berths:4,cranes:5,trucks:18,vessels:[]}));
app.post('/api/incidents',auth,(req,res)=>{const inc={id:`INC-${Date.now()}`,...req.body,status:'Open',createdAt:new Date().toISOString()};db.incidents.push(inc);db.audits.push({id:`AUD-${Date.now()}`,action:'incident.created',actor:req.user.email,entity:inc.id,at:inc.createdAt});save();res.status(201).json(inc)});
app.post('/api/optimize',auth,(req,res)=>{const {horizon='6h'}=req.body||{};res.json({status:'feasible',algorithm:'deterministic-four-agent-v1',horizon,incumbent:true,reasonCodes:['berth-compatible','crane-capacity','operator-certified','truck-capacity'],recommendations:[{vessel:'MV Kaveri',berth:'B2',cranes:['C1','C3'],trucks:['T5','T10']}],snapshotVersion:3,objective:'weighted waiting+tardiness+fuel+disruption'})});
app.post('/api/approvals/:id/approve',auth,requireManager,(req,res)=>{const existing={id:req.params.id,status:'approved',approvedBy:req.user.email,at:new Date().toISOString(),snapshotVersion:req.body.snapshotVersion};db.approvals.push(existing);db.audits.push({id:`AUD-${Date.now()}`,action:'approval.approved',actor:req.user.email,entity:req.params.id,at:existing.at});save();res.json(existing)});
app.post('/api/simulation',auth,(req,res)=>{const seed=Number(req.body?.seed||2026);const delay=Number(req.body?.delayMinutes||60);const baselineCost=852000;const optimizedCost=Math.max(0,baselineCost-delay*1250);res.json({seed,preset:req.body?.preset||'custom',baseline:{waitingHours:4.5,turnaroundHours:8.2,cost:baselineCost},optimized:{waitingHours:3.4,turnaroundHours:6.1,cost:optimizedCost,savings:baselineCost-optimizedCost},modifiedState:false,events:[{at:'T+00',event:'Scenario cloned from snapshot'}]})});
app.get('/api/audit',auth,(req,res)=>res.json(db.audits));
app.use(express.static(path.resolve('dist'))); app.use((req,res,next)=>{if(req.path.startsWith('/api'))return next();const file=path.resolve('dist/index.html');res.sendFile(file)});
const port=process.env.PORT||4174; app.listen(port,()=>console.log(`PortLens API listening on http://localhost:${port}`));
