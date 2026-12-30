import {useState} from "react"
import {Link,useNavigate} from "react-router-dom"
import {ArrowRight,Eye,EyeOff,Search,KeyRound} from "lucide-react"
import Brand from "../components/Brand"
import {api} from "../services/api"
export default function LoginPage(){
 const navigate=useNavigate()
 const [visible,show]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("")
 async function submit(event){
  event.preventDefault()
  setBusy(true)
  setError("")
  try{
   await api("login",Object.fromEntries(new FormData(event.currentTarget)))
   navigate("/manage",{replace:true})
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <main className="welcome">
  <section className="property">
    <Brand light/>
    <div><p className="eyebrow">Supun Arcade &nbsp; / &nbsp; Guest care</p>
    <h1>Every stay has<br/>a <em>story.</em></h1>
    <p>See what guests loved, where they need help and how your team responded.</p></div>
  </section>
  <section className="entry">
   <form onSubmit={submit}>
    <span className="key-icon"><KeyRound size={23}/></span>
    <p className="eyebrow">Staff portal</p><h2>Welcome back</h2>
    <p>Sign in to manage guest feedback.</p>
    <label>Work email<input required type="email" name="email" autoComplete="username" placeholder="name@supungroup.lk"/></label>
    <label htmlFor="password">Password</label>
    <div className="secret"><input id="password" name="password" required type={visible?"text":"password"} autoComplete="current-password" placeholder="Enter your password"/>
    <button type="button" aria-label={visible?"Hide password":"Show password"} onClick={()=>show(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></div>
    {error&&<p role="alert" className="field-error">{error}</p>}
    <button className="primary" disabled={busy}>{busy?"Signing in…":"Sign in"} <ArrowRight size={18}/></button>
    <Link to="/track"><Search size={16}/> Track your feedback as a guest</Link>
   </form>
  </section>
 </main>
}
