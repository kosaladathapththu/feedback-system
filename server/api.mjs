import {randomBytes,timingSafeEqual} from 'node:crypto'
import {query,hash} from './db.mjs'
import {categoriesByZone,getRatingBand,validateDetails} from '../src/utils/feedback.js'
const sessions=new Map(), hits=new Map()
setInterval(()=>{
 hits.clear()
 for(const [key,value] of sessions) if(value.expires<Date.now()) sessions.delete(key)
},60000).unref()
function check(ok,message='Check the fields and try again.',status=400){
 if(!ok) throw Object.assign(new Error(message),{status})
}
function field(value,max=1000){
 check(typeof value==='string' && value.length<=max)
 return value.trim()
}
async function handle(req,res){
 check(req.method==='POST' && req.headers['content-type']==='application/json')
 const action=req.url.slice(1)
 const key=req.socket.remoteAddress+action
 hits.set(key,(hits.get(key)||0)+1)
 check(hits.get(key)<(['login','credentials','add'].includes(action)?11:120),'Too many requests. Try again in a minute.',429)
 let raw=''
 req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;check(raw.length<24000)}
 const b=JSON.parse(raw)
 check(b && typeof b==='object')
 const token=req.headers.cookie?.match(/(?:^|; *)supun=([a-f0-9]+)/)?.[1]
 const cookie=(value,age)=>res.setHeader('Set-Cookie','supun='+value+'; HttpOnly; Path=/api; SameSite=Strict; Max-Age='+age+(req.socket.encrypted||req.headers['x-forwarded-proto']==='https'?'; Secure':''))
 if(action==='login'){
 const [u]=await query('SELECT * FROM staff WHERE email=? AND active=1',[field(b.email,254)])
 const computed=hash(field(b.password,256),u?.passwordHash.split(':')[0])
 check(u && timingSafeEqual(Buffer.from(computed),Buffer.from(u.passwordHash)),'Check your email and password.',401)
 const id=randomBytes(32).toString('hex')
 sessions.set(id,{id:u.id,version:u.passwordHash,expires:Date.now()+28800000})
 cookie(id,28800)
 return true
 }
 if(action==='logout'){sessions.delete(token);cookie('',0);return true}
 if(action==='location'||action==='submit'){
 const [l]=await query('SELECT * FROM locations WHERE code=? AND active=1',[field(b.code,40)])
 check(l,'This location is unavailable.',404)
 if(action==='location') return l
 const {rating,categories}=b
 check(Number.isInteger(rating)&&rating>=1&&rating<=5)
 const options=categoriesByZone[l.zone][getRatingBand(rating)]
 check(Array.isArray(categories)&&new Set(categories).size===categories.length&&categories.every(v=>options.includes(v))&&(rating>3||categories.length))
 const other=field(b.otherDetail)
 check(other||!categories.some(v=>['Other issue','Other suggestion','Something else'].includes(v)))
 const details={rating,comment:field(b.comment),customerName:field(b.customerName,100),email:field(b.email,254),phone:field(b.phone,25)}
 check(!Object.keys(validateDetails(details)).length)
 const ref='FB-'+randomBytes(8).toString('hex').toUpperCase()
 await query('INSERT INTO feedback(feedbackId,locationId,locationName,zone,rating,categories,comment,otherDetail,customerName,email,phone,urgent,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))',[ref,l.code,l.name,l.zone,rating,JSON.stringify(categories),details.comment,other,details.customerName,details.email,details.phone,rating<=2&&b.urgent===true])
 return ref
 }
 if(action==='track'){
 const [row]=await query('SELECT feedbackId,locationName,categories,status,resolutionNote,createdAt FROM feedback WHERE feedbackId=?',[field(b.reference,40)])
 check(row,'We could not find that feedback reference.',404)
 return decode(row)
 }
 const s=sessions.get(token)
 const record=s?.expires>Date.now() && (await query('SELECT s.*,r.canResolve,r.canManageLocations,r.name AS roleName FROM staff s JOIN staff_roles r ON r.id=s.role WHERE s.active=1 AND s.id=?',[s.id]))[0]
 check(record && record.passwordHash===s.version,'Please sign in again.',401)
 const user={id:record.id,name:record.name,email:record.email,role:record.role,active:record.active,roleName:record.roleName,canResolve:Boolean(record.canResolve),canManageLocations:Boolean(record.canManageLocations)}
 if(action==='roles'||action==='createRole'){
   check(user.role==='admin','Administrator access required.',403)
   if(action==='createRole'){
     const name=field(b.name,60).replace(/\s+/g,' ')
     check(name && !['admin','administrator','manager'].includes(name.toLowerCase()),'Choose a unique role name.')
     try{
       await query('INSERT INTO staff_roles(id,name,canResolve,canManageLocations) VALUES(?,?,?,?)',[randomBytes(8).toString('hex'),name,b.canResolve===true,b.canManageLocations===true])
     }catch(error){
       if(error.code==='ER_DUP_ENTRY') check(false,'That role already exists.',409)
       throw error
     }
   }
   return query('SELECT * FROM staff_roles ORDER BY name')
 }
 if(action==='credentials'||action==='add'){
   const adding=action==='add'
   const self=!adding && Number(b.id)===user.id
   check(self||user.role==='admin','Administrator access required.',403)
   if(!adding){
     const proof=hash(field(b.currentPassword,256),record.passwordHash.split(':')[0])
     check(timingSafeEqual(Buffer.from(proof),Buffer.from(record.passwordHash)),'Your current password is incorrect.',403)
   }
   const name=field(b.name,100),email=field(b.email,254)
   check(name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a name and valid email.')
   const password=field(b.password??'',256)
   check(!b.password||password===b.password,'Remove leading or trailing spaces from the new password.')
   check((!adding&&!password)||password.length>=8,'Use at least 8 characters.')
   const role=self?user.role:b.role
   check(typeof role==='string' && (await query('SELECT id FROM staff_roles WHERE id=?',[role]))[0]?.id===role,'Select an existing role.')
   if(adding){
     await query('INSERT INTO staff(name,email,passwordHash,role) VALUES(?,?,?,?)',[name,email,hash(password),role])
   }else{
     const [target]=await query('SELECT passwordHash FROM staff WHERE id=?',[Number(b.id)])
     check(target,'Account not found.',404)
     const version=password?hash(password):target.passwordHash
     const result=await query('UPDATE staff SET name=?,email=?,role=?,passwordHash=? WHERE id=? AND passwordHash=?',[name,email,role,version,Number(b.id),target.passwordHash])
     check(result.affectedRows,'Account changed. Refresh and retry.',409)
     if(self) s.version=version
   }
   return true
 }
 if(action==='session') return user
 if(action==='feedback') return (await query('SELECT *,feedbackId AS id FROM feedback ORDER BY createdAt DESC')).map(decode)
 if(action==='update'){
 check(user.canResolve,'This role has read-only feedback access.',403)
 check(['open','in_progress','resolved'].includes(b.status))
 const result=await query("UPDATE feedback SET status=?,resolutionNote=?,updatedAt=UTC_TIMESTAMP(3),resolvedAt=IF(?='resolved',COALESCE(resolvedAt,UTC_TIMESTAMP(3)),NULL) WHERE feedbackId=?",[b.status,field(b.resolutionNote,4000),b.status,field(b.id,40)])
 check(result.affectedRows)
 return true
 }
 if(action==='locations') return query('SELECT * FROM locations ORDER BY name')
 if(action==='users') return user.role==='admin'?query('SELECT id,name,email,role,active FROM staff'):[user]
 if(action==='save'){
 check(user.canManageLocations,'Location management permission required.',403)
 const args=[field(b.code,40).toUpperCase(),field(b.name,120),b.zone,field(b.floor??'',40),Number(Boolean(b.active))]
 check(/^[A-Z0-9_-]+$/.test(args[0])&&args[1]&&Object.hasOwn(categoriesByZone,b.zone))
 if(b.id) await query('UPDATE locations SET name=?,zone=?,floor=?,active=? WHERE id=?',[...args.slice(1),Number(b.id)])
 else await query('INSERT INTO locations(code,name,zone,floor,active) VALUES(?,?,?,?,?)',args)
 return true
 }
 check(false,'Unknown action.',404)
}
function decode(row){
 if("urgent" in row)row.urgent=Boolean(row.urgent)
 if(typeof row.categories==='string') row.categories=JSON.parse(row.categories)
 return row
}
export default async function api(req,res){
 res.setHeader('Content-Type','application/json')
 res.setHeader('Cache-Control','no-store')
 try{res.end(JSON.stringify(await handle(req,res)))}
 catch(e){
 res.statusCode=e.status||(e.code==='ER_DUP_ENTRY'?409:e instanceof SyntaxError?400:500)
 if(res.statusCode===500) console.error(e.code||e.name)
 res.end(JSON.stringify({error:e.status?e.message:res.statusCode===409?'This code or email already exists.':'Request failed. Please try again.'}))
 }
}

