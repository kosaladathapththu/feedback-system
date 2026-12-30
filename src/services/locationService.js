import {api} from './api'
export const getLocationByCode=code=>api('location',{code})
