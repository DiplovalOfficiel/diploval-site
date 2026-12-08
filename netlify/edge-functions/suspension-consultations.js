// Le formulaire historique envoie vers la page de remerciement. Netlify Forms
// accepte également les soumissions par nom sur d’autres chemins.
const suspended=new Set(["contribution-numerisation-v1-1","contribution-le-pouvoir-face-au-droit-version-1-0"]);
const historicalPaths=new Set(["/merci-contribution","/merci-contribution.html","/dossier-numerisation","/dossier-numerisation.html","/dossiers/le-pouvoir-face-au-droit","/dossiers/numerisation-securite-resilience"]);
const closed=()=>new Response("La réception des contributions est temporairement suspendue afin de renforcer les garanties de confidentialité des participants.",{status:403,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store","X-Diploval-Participation":"suspendue"}});
export default async function handle(request,context){
 const path=new URL(request.url).pathname.replace(/\/$/,"");
 if(historicalPaths.has(path))return closed();
 const type=(request.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
 if(type==="application/x-www-form-urlencoded"||type==="multipart/form-data"){
  try{
   const data=await request.clone().formData();
   if(data.getAll("form-name").some(name=>suspended.has(name)))return closed();
  }catch{return new Response("Formulaire illisible.",{status:400});}
 }
 return context.next();
}
export const config={path:"/*",method:"POST"};
