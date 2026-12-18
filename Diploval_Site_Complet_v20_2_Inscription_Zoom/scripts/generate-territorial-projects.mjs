import fs from 'node:fs';
import path from 'node:path';
const cats=new Set(['Action','Inspirant','Difficulté','Abandon']),parts=new Set(['gouvernance','propositions','budget','cooperation','innovation','coconstruction','consultation']);
export function generateTerritorialProjects(root){
 const register=JSON.parse(fs.readFileSync(path.join(root,'content/territoires-projets.json'),'utf8'));
 if(register.version!==1||!Array.isArray(register.projects))throw Error('Invalid public projects register');
 const ids=new Set();
 const safeURL=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
 for(const x of register.projects){if(!/^DT-\d{3,}$/.test(x.id)||ids.has(x.id)||!cats.has(x.cat)||!['commune','dep','region','theme','project','date','status','facts','basis','need'].every(k=>typeof x[k]==='string'&&x[k].trim())||!safeURL(x.source)||x.source2&&!safeURL(x.source2)||x.budget!=null&&(!Number.isFinite(x.budget)||x.budget<0)||x.participation&&(!Array.isArray(x.participation)||x.participation.some(k=>!parts.has(k))))throw Error('Invalid public project '+x.id);ids.add(x.id)}
 fs.writeFileSync(path.join(root,'territoires/projets-data.js'),'window.DIPLOVAL_TERRITORY_PROJECTS='+JSON.stringify(register.projects).replace(/</g,'\\u003c')+';\n');
}
