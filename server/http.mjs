import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import api from './api.mjs'
import {db} from './db.mjs'
const types={css:'text/css',js:'text/javascript',png:'image/png',jpeg:'image/jpeg',avif:'image/avif',svg:'image/svg+xml'}
export function createApp(){
 const app=createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','DENY')
 if(path.startsWith('/api/')){
 req.url=path.slice(4)
 return api(req,res)
 }
 const asset=/^\/(?:assets\/|images\/)?[\w-]+\.(css|js|png|jpeg|avif|svg)$/.exec(path)
 try{
 const content=await readFile('dist'+(asset?path:'/index.html'))
 res.setHeader('Content-Type',asset?types[asset[1]]:'text/html; charset=utf-8')
 res.end(content)
 }catch{res.writeHead(404);res.end('Build the app first or check the URL.')}
 })
 app.on('close',()=>db.end())
 return app
}
