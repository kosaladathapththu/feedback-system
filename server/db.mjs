import mysql from 'mysql2/promise'
import {randomBytes,scryptSync} from 'node:crypto'
import {existsSync} from 'node:fs'
if(existsSync('.env.mysql.local')) process.loadEnvFile('.env.mysql.local')
export const host=process.env.DB_HOST || '127.0.0.1'
export const port=Number(process.env.DB_PORT || 3306)
export const db=mysql.createPool({host,port,database:process.env.DB_NAME || 'supun_feedback',user:process.env.DB_USER || 'supun_feedback_app',password:process.env.DB_PASSWORD,timezone:'Z',connectionLimit:8})
export function hash(password,salt=randomBytes(16).toString('hex')){
 return salt+':'+scryptSync(password,salt,64).toString('hex')
}
export async function query(sql,args=[]){
 const [rows]=await db.execute(sql,args)
 return rows
}
