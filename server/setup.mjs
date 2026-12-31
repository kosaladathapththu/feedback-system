import mysql from 'mysql2/promise'
import {randomBytes} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {host,port,hash} from './db.mjs'
import locations from './locations.mjs'
const hosted=process.argv.includes('--hosted')
const {DB_NAME,DB_USER,DB_PASSWORD,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env
if(hosted && (!DB_NAME || !DB_USER || !DB_PASSWORD))
 throw new Error('Set DB_NAME, DB_USER and DB_PASSWORD first')
if(!hosted && (DB_NAME || DB_USER))
 throw new Error('Use --hosted for a pre-created database')
const c=await mysql.createConnection(hosted ?
 {host,port,database:DB_NAME,user:DB_USER,password:DB_PASSWORD} :
 {host,port,user:process.env.DB_ADMIN || 'root',password:process.env.DB_ADMIN_PASSWORD || ''})
try {
 if(!hosted){
 await c.query('CREATE DATABASE IF NOT EXISTS supun_feedback CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
 await c.query('USE supun_feedback')
 }
 await c.query("CREATE TABLE IF NOT EXISTS staff_roles (id VARCHAR(16) PRIMARY KEY, name VARCHAR(60) NOT NULL UNIQUE, canResolve BOOLEAN NOT NULL, canManageLocations BOOLEAN NOT NULL)")
 await c.query("INSERT INTO staff_roles VALUES ('admin','Administrator',1,1),('manager','Manager',1,0) ON DUPLICATE KEY UPDATE id=id")
 await c.query('CREATE TABLE IF NOT EXISTS locations(id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) UNIQUE NOT NULL,name VARCHAR(120) NOT NULL,zone VARCHAR(32) NOT NULL,floor VARCHAR(40),active BOOLEAN NOT NULL)')
 await c.query('CREATE TABLE IF NOT EXISTS staff(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(100),email VARCHAR(254) UNIQUE NOT NULL,passwordHash VARCHAR(180) NOT NULL,role VARCHAR(16),active BOOLEAN DEFAULT TRUE)')
 await c.query("CREATE TABLE IF NOT EXISTS feedback(feedbackId VARCHAR(40) PRIMARY KEY,locationId VARCHAR(40),locationName VARCHAR(120),zone VARCHAR(32),rating TINYINT,categories JSON,comment TEXT,otherDetail TEXT,customerName VARCHAR(100),email VARCHAR(254),phone VARCHAR(30),urgent BOOLEAN,status VARCHAR(20) DEFAULT 'open',resolutionNote TEXT,createdAt DATETIME(3),updatedAt DATETIME(3),resolvedAt DATETIME(3),INDEX(createdAt))")
 for(const l of locations) await c.execute('INSERT INTO locations(code,name,zone,floor,active) VALUES(?,?,?,?,1) ON DUPLICATE KEY UPDATE id=id',[l.code,l.name,l.zone,l.floor])
 if(!hosted){
 if(!process.env.DB_PASSWORD){
 const password=randomBytes(25).toString('hex')
 await c.query("CREATE USER 'supun_feedback_app'@'localhost' IDENTIFIED BY ?",[password])
 writeFileSync('.env.mysql.local','DB_PASSWORD='+password+'\n',{flag:'wx'})
 }
 await c.query("GRANT SELECT,INSERT,UPDATE ON supun_feedback.* TO 'supun_feedback_app'@'localhost'")
 }
 if(!(await c.query('SELECT id FROM staff LIMIT 1'))[0].length){
 if(hosted){
 if(!ADMIN_EMAIL?.includes('@') || ADMIN_EMAIL.length>254 || !(ADMIN_PASSWORD?.length>=16))
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (16+ characters) for first setup')
 await c.execute("INSERT INTO staff(name,email,passwordHash,role) VALUES('Administrator',?,?,'admin')",[ADMIN_EMAIL,hash(ADMIN_PASSWORD)])
 }else{
 const password=randomBytes(16).toString('hex')
 writeFileSync('.env.admin.local','ADMIN_EMAIL=admin@supungroup.lk\nADMIN_PASSWORD='+password+'\n',{flag:'wx'})
 await c.execute("INSERT INTO staff(name,email,passwordHash,role) VALUES('Administrator','admin@supungroup.lk',?,'admin')",[hash(password)])
 }
 }
 console.log('Database ready')
} finally {await c.end()}
