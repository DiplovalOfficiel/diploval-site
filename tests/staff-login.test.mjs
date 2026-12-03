import test from 'node:test';
import assert from 'node:assert/strict';
import {createStaffLogin} from '../netlify/lib/staff-login.mjs';
function setup({grants={active:true,roles:['redacteur']},user={id:42},ok=true}={}){
 let issued=0,requests=0;
 const login=createStaffLogin({auth:{async issueSession({accessToken}){assert.equal(accessToken,'test-token');issued++;return {cookie:'test-cookie',expiresAt:123}}},loadGrants:async id=>{assert.equal(id,'github:42');return grants},fetchImpl:async(url,options)=>{requests++;assert.equal(url,'https://api.github.com/user');assert.equal(options.headers.Authorization,'Bearer test-token');assert.equal(options.redirect,'error');return {ok,json:async()=>user}}});
 return {login,issued:()=>issued,requests:()=>requests};
}
test('authorized identity opens session',async()=>{const s=setup();assert.deepEqual(await s.login({accessToken:'test-token'}),{staffId:'github:42',cookie:'test-cookie',expiresAt:123});assert.equal(s.issued(),1)});
test('disabled, unknown and malformed grants cannot open sessions',async()=>{for(const grants of [null,{active:false,roles:['responsable']},{active:true,roles:['admin']},{active:true,roles:[]}]){const s=setup({grants});assert.equal(await s.login({accessToken:'test-token'}),null);assert.equal(s.issued(),0)}});
test('failed or malformed GitHub response cannot open sessions',async()=>{for(const options of [{ok:false},{user:null},{user:{id:'42'}},{user:{id:0}}]){const s=setup(options);assert.equal(await s.login({accessToken:'test-token'}),null);assert.equal(s.issued(),0)}});
test('invalid token rejected before external request',async()=>{const s=setup();for(const accessToken of [null,'','bad token','x'.repeat(4097)])assert.equal(await s.login({accessToken}),null);assert.equal(s.requests(),0);assert.equal(s.issued(),0)});
