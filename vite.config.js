import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import api from './server/api.mjs'
import {db} from "./server/db.mjs"
function install(server){ server.httpServer?.once("close",()=>db.end()); server.middlewares.use('/api',api) }
export default defineConfig({
 plugins:[react(),{name:'feedback-api',configureServer:install,configurePreviewServer:install}],
 server:{host:'127.0.0.1',cors:false}
})
