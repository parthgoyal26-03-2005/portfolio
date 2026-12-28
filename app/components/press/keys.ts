import {KINETIC_TOOLKIT} from "@/app/lib/toolkit";

// Each physical switch and its keyboard-accessible equivalent share one entry.
const notes = {
 react:"I build the room and message interfaces in DarkComms with React.",
 nextjs:"I use Next.js for the RecoverAI dashboard and this portfolio.",
 typescript:"I use typed data models across Kuru and RecoverAI.",
 javascript:"I customize product interactions in the Newora Shopify theme.",
 tailwindcss:"I use utility classes for responsive interfaces.",
 shopify:"I worked on Newora navigation, product galleries and INR formatting.",
 nodejs:"I run the DarkComms messaging server on Node.js.",
 python:"I worked on Django REST endpoints for Viranchi AI at PayMe India.",
 postgresql:"I store payment investigation records in RecoverAI.",
 mongodb:"I use MongoDB in the MERN stack behind Planora.",
 websockets:"I use persistent connections for DarkComms rooms.",
 electron:"I connect Kuru's React controls to the Windows desktop.",
 git:"I use branches to review changes before they reach a release.",
 github:"I host my public project sources and track contributions here.",
 vercel:"I use Vercel to host web frontends.",
 langchain:"I use chains to connect document retrieval and language models.",
 ollama:"I use local models to prototype AI integrations.",
 qdrant:"I use vector search to retrieve related text for RAG."
};
export const keys=Object.entries(notes).map(([id,note])=>{
 const tool=KINETIC_TOOLKIT.find(t=>t.id===id);
 return {id,note,name:tool?.name??(id==="shopify"?"Shopify":"Electron"),
 group:tool?.group??(id==="shopify"?"Frontend":"Backend")};
});
