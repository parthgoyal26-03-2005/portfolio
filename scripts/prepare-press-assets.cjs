// Derivatives of the approved monogram and existing portfolio sprite frames.
const fs=require("node:fs/promises");
const {createHash}=require("node:crypto");
const path=require("node:path");
const sharp=require("sharp");
const root=path.resolve(__dirname,"..");
const press=path.join(root,"app","components","press");
const pub=path.join(root,"public");
const size=32,columns=10;
async function main(){
  const brand=path.join(pub,"branding");
  await fs.mkdir(brand,{recursive:true});
  for(const variant of ["ink","ivory"]){
    const source=path.join(press,`brand-${variant}.svg`);
    await sharp(source).resize({height:512}).png().toFile(path.join(brand,`pg-${variant}.png`));
  }
  async function tile(px,mark){
    const input=await sharp(path.join(press,"brand-ivory.svg")).resize({height:mark}).toBuffer();
    return sharp({create:{width:px,height:px,channels:3,background:"#171615"}})
      .composite([{input,gravity:"centre"}]).png().toBuffer();
  }
  await fs.writeFile(path.join(root,"app","icon.png"),await tile(48,39));
  await fs.writeFile(path.join(root,"app","apple-icon.png"),await tile(180,130));
  const icon=await tile(32,26);
  const header=Buffer.alloc(22);
  header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);
  header[6]=32;header[7]=32;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);
  header.writeUInt32LE(icon.length,14);header.writeUInt32LE(22,18);
  await fs.writeFile(path.join(root,"app","favicon.ico"),Buffer.concat([header,icon]));
  const card=path.join(root,"app","opengraph-image.png");
  const original=await fs.readFile(card);
  const [r,g,b]=await sharp(original).extract({left:64,top:53,width:1,height:1}).removeAlpha().raw().toBuffer();
  const patch=await sharp({create:{width:91,height:82,channels:3,background:{r,g,b}}}).png().toBuffer();
  const stamp=await sharp(path.join(press,"brand-ink.svg")).resize({height:62}).png().toBuffer();
  await sharp(original).composite([{input:patch,left:64,top:50},{input:stamp,left:70,top:61}]).png().toFile(card);
  if(process.argv[2]){
    const pdf=await fs.readFile(path.join(pub,"resume.pdf"));
    const hash=createHash("sha256").update(pdf).digest("hex").slice(0,8);
    await sharp(process.argv[2]).resize({width:760,withoutEnlargement:true})
      .webp({quality:87}).toFile(path.join(brand,`resume-${hash}.webp`));
  }
  const manifest=JSON.parse(await fs.readFile(path.join(pub,"neko","manifest.json"),"utf8"));
  const clips=[...Object.values(manifest.clips),...Object.values(manifest.directionalWalk)];
  const frames=[...new Set(clips.flatMap(clip=>clip.frames).map(frame=>"/neko/"+frame))];
  for(const pose of ["groom","paw"])for(let i=0;i<9;i++)frames.push(`${pose}/${i}.webp`);
  const layers=await Promise.all(frames.map(async (frame,i)=>({
    input:await sharp(frame.startsWith("/")?path.join(pub,frame.slice(1)):path.join(press,frame))
      .resize(size,size,{kernel:"nearest"}).png().toBuffer(),
    left:(i%columns)*size,top:Math.floor(i/columns)*size,
  })));
  await sharp({create:{width:columns*size,height:Math.ceil(frames.length/columns)*size,channels:4,background:"#00000000"}})
    .composite(layers).webp({lossless:true}).toFile(path.join(pub,"neko","press-sheet.webp"));
  await fs.writeFile(path.join(press,"neko-sheet.json"),JSON.stringify({size,columns,frames},null,2)+"\n");
}
main().catch(error=>{console.error(error);process.exitCode=1});
