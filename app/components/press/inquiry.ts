export const categories=[
 "Website development","Shopify and e-commerce","Full-stack application",
 "Real-time application","AI integration","Backend and API development","Other"
];
export type Inquiry={name:string;email:string;category:string;budget:string;timeline:string;description:string};
export const limits={name:100,email:254,category:64,budget:80,timeline:80,description:4200};
export function validate(input:unknown):Inquiry|null {
 if(!input||typeof input!=="object")return null;
 const fields={} as Inquiry;
 for(const key of Object.keys(limits) as (keyof Inquiry)[]){
  const value=(input as Record<string,unknown>)[key]??"";
  if(typeof value!=="string"||value.length>limits[key])return null;
  if([...value].some(c=>(c.charCodeAt(0)<32&&!(key==="description"&&"\n\r\t".includes(c)))||c.charCodeAt(0)===127))return null;
  fields[key]=value.trim();
 }
 const local=fields.email.split("@")[0];
 if(!fields.name||!categories.includes(fields.category)||fields.description.length<10||
   !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(fields.email)||
   local.length>64||local.startsWith(".")||local.endsWith(".")||local.includes(".."))return null;
 return fields;
}
