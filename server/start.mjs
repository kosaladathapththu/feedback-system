import {createApp} from './http.mjs'
const port=Number(process.env.PORT||4173)
const host=process.env.HOST || '127.0.0.1'
createApp().listen(port,host,()=>console.log('Supun Arcade listening on '+host+':'+port))
