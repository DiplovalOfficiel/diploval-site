import {getStore} from "@netlify/blobs";
import {createParticipationPublicRuntime} from "../lib/participation-public-runtime.mjs";
export const config={path:["/api/participation","/api/participation/retrait"],rateLimit:{windowLimit:10,windowSize:60,aggregateBy:["ip","domain"]}};
const handler=createParticipationPublicRuntime({env:process.env,getStore});
export default (request,context)=>handler(request,context);
