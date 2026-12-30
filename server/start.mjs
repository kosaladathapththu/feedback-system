import {createApp} from './http.mjs'
const port=Number(process.env.PORT||4173)
createApp().listen(port,'127.0.0.1',()=>console.log('Supun Arcade running at http://127.0.0.1:'+port))
