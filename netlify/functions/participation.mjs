import {preview,previewCitizen} from "../lib/participation-preview.mjs";
import {getDeployStore,getStore} from "@netlify/blobs";
import {createParticipationPublicRuntime} from "../lib/participation-public-runtime.mjs";
export const config={path:["/api/participation","/api/participation/retrait","/recette-pr71"],rateLimit:{windowLimit:10,windowSize:60,aggregateBy:["ip","domain"]}};
const handler=createParticipationPublicRuntime({env:process.env,getStore});
export default (request,context)=>new URL(request.url).pathname==="/recette-pr71"
  ? preview(request,context,getDeployStore)
  : context.deploy?.context==="deploy-preview" ? previewCitizen(request,context,getDeployStore) : handler(request,context);
