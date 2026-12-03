import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createStaffOAuth} from '../netlify/lib/staff-oauth.mjs';
const origin='https://example.org',path='/.netlify/functions/staff-oauth-callback';
function fixture({scope='read:user',allowed=true}={}){
 const records=new Map();let seq=0,exchanges=0,logins=0,clock=1000;
 const store={async getWithMetadata(k){return structuredClone(records.get(k)??null)},async set(k,v,o){const old=records.get(k);if(old?o.onlyIfMatch!==old.etag:!o.onlyIfNew)return {modified:false};const etag=String(++seq);records.set(k,{data:JSON.parse(v),etag});return {modified:true,etag}}};
 const api=createStaffOAuth({origin,clientId:'client',clientSecret:'secret',store,now:()=>clock,allowAttempt:async()=>allowed,service:{async login({accessToken}){assert.equal(accessToken,'test-token');logins++;return {cookie:'session=test; Secure; HttpOnly'}}},fetchImpl:async(url,options)=>{exchanges++;assert.equal(url,'https://github.com/login/oauth/access_token');assert.equal(options.body.get('client_secret'),'secret');assert.equal(options.body.get('redirect_uri'),origin+path);assert.equal(createHash('sha256').update(options.body.get('code_verifier')).digest('base64url'),challenge);return {ok:true,json:async()=>({access_token:'test-token',scope,token_type:'bearer'})}}});
 let challenge;
 async function start(){const res=await api.start(new Request(origin+'/start',{method:'POST',headers:{origin}}));const url=new URL(res.headers.get('location'));challenge=url.searchParams.get('code_challenge');return {res,url,cookie:res.headers.getSetCookie()[0].split(';')[0]}}
 const finish=(s,state=s.url.searchParams.get('state'))=>api.finish(new Request(origin+path+'?code=abc&state='+state,{headers:{cookie:s.cookie}}));
 return {api,start,finish,exchanges:()=>exchanges,logins:()=>logins,expire:()=>{clock+=600001}};
}
test('PKCE flow, session cookie, single-use state',async()=>{const f=fixture(),s=await f.start();assert.equal(s.res.status,303);assert.equal(s.url.origin,'https://github.com');assert.equal(s.url.searchParams.get('scope'),'read:user');assert.equal(s.url.searchParams.get('code_challenge_method'),'S256');assert.match(s.res.headers.getSetCookie()[0],/Secure; HttpOnly; SameSite=Lax/);const r=await f.finish(s);assert.equal(r.headers.get('location'),origin+'/admin/atelier/');assert.equal(r.headers.getSetCookie().length,2);assert.equal((await f.finish(s)).headers.get('location'),origin+'/admin/atelier/?connexion=refusee');assert.equal(f.exchanges(),1);assert.equal(f.logins(),1)});
test('wrong or expired state never exchanges code',async()=>{const f=fixture(),s=await f.start();await f.finish(s,'A'.repeat(43));f.expire();await f.finish(s);assert.equal(f.exchanges(),0)});
test('excessive scopes rejected',async()=>{const f=fixture({scope:'read:user,repo'}),s=await f.start();assert.match((await f.finish(s)).headers.get('location'),/connexion=refusee/);assert.equal(f.logins(),0)});
test('start origin and rate limiting enforced',async()=>{const f=fixture({allowed:false});assert.equal((await f.api.start(new Request(origin+'/start',{method:'POST',headers:{origin:'https://evil.org'}}))).status,403);assert.equal((await f.api.start(new Request(origin+'/start',{method:'POST',headers:{origin}}))).status,429)});
