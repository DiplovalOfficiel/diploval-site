// Candidate entry point. Copy to netlify/functions only after explicit staging approval.
// Install the same handler under staff-oauth-start.mjs, staff-oauth-callback.mjs
// and staff-editorial.mjs, or generate wrappers with the same import.
import {getStore} from '@netlify/blobs';
import {createStaffStaging} from '../lib/staff-staging.mjs';
export default async function handler(request,context){
 try{return await createStaffStaging({getStore,env:process.env})(request,context)}
 catch{return new Response(null,{status:503,headers:{'Cache-Control':'private, no-store'}})}
}
