import {api} from './api'
export const getLocations=()=>api('locations')
export const getUsers=()=>api('users')
export const saveLocation=data=>api('save',data)
