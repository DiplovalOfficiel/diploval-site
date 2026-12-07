import fs from "node:fs";
import path from "node:path";
import {prepareConsultations} from "../../Diploval_Site_Complet_v20_2_Inscription_Zoom/scripts/consultations.mjs";
if(process.env.GITHUB_ACTIONS!=="true"||process.env.CONTEXT==="production")throw Error("Essai réservé à la CI.");
const root=path.resolve("Diploval_Site_Complet_v20_2_Inscription_Zoom");
const pubs=JSON.parse(fs.readFileSync(path.join(root,"content/publications.json"),"utf8")).publications;
const config=JSON.parse(fs.readFileSync(new URL("./v04/droit-candidat-v1.json",import.meta.url),"utf8"));
const release=process.argv.includes('--citizen')?JSON.parse(fs.readFileSync(new URL('./v04/pilot-release.json',import.meta.url),'utf8')):null;
prepareConsultations(root,pubs,{modularPreview:config,modularCitizenPreview:release});
