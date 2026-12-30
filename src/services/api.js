export async function api(action,data={}){
 const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await response.json()
 if(!response.ok){
 if(response.status===401 && location.pathname.startsWith('/manage')) location.assign('/login')
 throw new Error(result.error)
 }
 return result
}
