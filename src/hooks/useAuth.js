import {useEffect,useState} from 'react'
import {api} from '../services/api'
export default function useAuth(){
 const [user,setUser]=useState()
 useEffect(()=>{api('session').then(setUser).catch(()=>setUser(null))},[])
 return user
}
