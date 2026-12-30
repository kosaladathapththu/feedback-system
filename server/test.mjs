import {strict as assert} from 'node:assert'
import mysql from 'mysql2/promise'
import {createApp} from './http.mjs'
import {host,port} from './db.mjs'
import {categoriesByZone} from '../src/utils/feedback.js'
import {randomBytes} from 'node:crypto'
import {hash,query} from './db.mjs'
const tag=randomBytes(12).toString('hex'), email=tag+'@example.invalid', password=randomBytes(20).toString('hex')
const server=createApp()
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let cookie='',ref
async function call(action,data={},status=200){
 const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+action,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await res.json()
 assert.equal(res.status,status,result.error)
 if(res.headers.has('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0]
 return result
}
try{
 await query("INSERT INTO staff(name,email,passwordHash,role) VALUES('Test admin',?,?,'admin')",[email,hash(password)])
 await call('feedback',{},401)
 assert.equal((await call('location',{code:'APT-401'})).name,'Apartment 401')
 await call('submit',{code:'APT-401',rating:6},400)
 ref=await call('submit',{code:'APT-401',rating:2,urgent:true,categories:[categoriesByZone.apartment.negative[0]],otherDetail:'',customerName:'Integration test',email:'',phone:'',comment:'Automated database check'})
 const row=await call('track',{reference:ref})
 assert.equal(row.status,'open')
 assert.ok(!('email' in row)&&!('comment' in row))
 await call('login',{email,password})
 assert.equal((await call('session')).role,'admin')
 assert.ok((await call('feedback')).find(f=>f.id===ref).urgent)
 assert.ok((await call('locations')).length)
 assert.ok((await call('users')).length)
 await call('update',{id:ref,status:'resolved',resolutionNote:'Complete'})
 await call('logout')
 await call('feedback',{},401)
 assert.equal((await call('track',{reference:ref})).resolutionNote,'Complete')
 await call('login',{email,password})
 const account={name:'Test manager',email:'m'+email,password:tag.slice(0,8),role:'manager'}
 await call('add',{...account,password:tag.slice(0,7)},400)
 await call('add',account)
 await call('login',{email:account.email,password:account.password})
 await call('add',account,403)
 await call('login',{email,password})
 await call('add',account,409)
 const manager=(await call('users')).find(u=>u.email===account.email)
 await call('credentials',{...account,currentPassword:password,id:manager.id,email:'n'+email,password:''})
 await call('login',{email:'n'+email,password:account.password})
 await call('add',{...account,currentPassword:account.password},403)
 const change={...account,id:manager.id,currentPassword:account.password,password:password,email:'n'+email}
 await call('credentials',{...change,currentPassword:'wrong'},403)
 await call('credentials',change)
 await call('logout')
 await call('login',{email:change.email,password:account.password},401)
 await call('login',{email:change.email,password})
 assert.equal((await call('session')).role,'manager')
 await call('createRole',{name:tag},403)
 await call('login',{email,password})
 const roles=await call('createRole',{name:tag})
 const role=roles.find(r=>r.name===tag).id
 await call('createRole',{name:tag},409)
 await call('credentials',{...change,currentPassword:password,role,password:''})
 await call('login',{email:change.email,password})
 assert.equal((await call('session')).role,role)
 assert.ok((await call('feedback')).some(f=>f.id===ref))
 await call('update',{id:ref,status:'open',resolutionNote:''},403)
 await call('save',{},403)
 await call('createRole',{name:tag},403)
 console.log('Guest and staff workflow passed')
}finally{
 await server.close()
 
 {
 const c=await mysql.createConnection({host,port,user:process.env.DB_ADMIN||'root',password:process.env.DB_ADMIN_PASSWORD||'',database:'supun_feedback'})
 await c.execute("DELETE FROM staff WHERE email IN (?,?,?)",[email,"m"+email,"n"+email])
 await c.execute("DELETE FROM staff_roles WHERE name=?",[tag])
 if(ref) await c.execute("DELETE FROM feedback WHERE feedbackId=? AND customerName='Integration test'",[ref])
 await c.end()
 }
}


