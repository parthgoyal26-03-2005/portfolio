import * as T from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {keys} from "./keys";

export type Part="pad"|"tools"|"enter";
const ease=(v:number,a=0,b=1)=>T.MathUtils.smoothstep(v,a,b);
const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

function paint(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void,scale=1){
 const canvas=document.createElement("canvas");canvas.width=width*scale;canvas.height=height*scale;
 const ctx=canvas.getContext("2d")!;
 ctx.scale(scale,scale);draw(ctx);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 return texture;
}

// Softboxes and black flags reflected in the clear layers and polished fasteners.
function studio(){
 const env=paint(256,128,c=>{
  c.scale(.5,.5);
  c.fillStyle="#353336";c.fillRect(0,0,512,256);
  for(const [x,y,w,h] of [[10,35,110,82],[148,18,39,169],[350,33,125,103],[0,208,512,22]]){
   c.fillStyle="white";c.fillRect(x,y,w,h);
  }
 });
 env.mapping=T.EquirectangularReflectionMapping;
 return env;
}

export function createRig(canvas:HTMLCanvasElement,part:Part,invalidate:()=>void){
 const hero=part==="pad",tools=part==="tools",end=part==="enter";
 const compact=matchMedia("(max-width:768px)").matches;
 const options:WebGLContextAttributes={alpha:true,antialias:devicePixelRatio<2,powerPreference:"low-power"};
 const context=canvas.getContext("webgl2",options) as WebGL2RenderingContext|null;
 if(!context)throw new Error("WebGL 2 unavailable");
 const renderer=new T.WebGLRenderer({canvas,context,...options});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.025,70);
 const group=new T.Group();
 // Mobile uses direct highlights instead of compiling a prefiltered environment
 // and clearcoat shaders on the critical path. Desktop retains the original studio.
 const env=compact?null:studio();
 scene.environment=env;
 scene.environmentIntensity=.65;
 const keyLight=new T.DirectionalLight(0xfff8ee,2.05);
 keyLight.position.set(-4,6,5);
 const edge=new T.DirectionalLight(end?0xff5a12:0xffeddb,2.3);
 edge.position.set(3,3,-2);
 const led=new T.PointLight(0xff4a06,1.2,3);
 scene.add(group,keyLight,edge,led,new T.HemisphereLight(0xfffdfa,0xb9a28b,.63));
 const surface=(color:number,roughness:number,metalness=0)=>compact
  ?new T.MeshPhongMaterial({color,shininess:8+(1-roughness)*105,specular:metalness>.5?0xaaa29a:0x37312d})
  :new T.MeshStandardMaterial({color,roughness,metalness});
 const steel=surface(0xe9ded2,.24,.93);
 const glass=compact?new T.MeshPhongMaterial({color:0xfafaff,transparent:true,opacity:.32,depthWrite:false,shininess:110,specular:0xaeb3c6})
  :new T.MeshPhysicalMaterial({color:0xfafaff,transparent:true,opacity:.32,depthWrite:false,roughness:.095,metalness:.22,clearcoat:1,ior:1.49});
 const orange=surface(0xff4d04,.59);
 const ink=surface(0x222020,.53);
 const brass=surface(0xeea44a,.3,.84);
 const shapes=new Map<string,T.BufferGeometry>();
 const labelImages:HTMLImageElement[]=[];
 function box(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.035){
  const id=[w,h,d,r].join("/");
  if(!shapes.has(id))shapes.set(id,new RoundedBoxGeometry(w,h,d,tools||compact?1:3,r));
  const mesh=new T.Mesh(shapes.get(id),mat);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 const floor=paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,127);
  g.addColorStop(0,end?"#ff4400":"#1e120bf5");g.addColorStop(.6,end?"#ff4c0050":"#170f0a87");g.addColorStop(1,"transparent");
  c.fillStyle=g;c.fillRect(0,0,256,256);
 });
 const shadow=new T.Mesh(new T.PlaneGeometry(tools?9:hero?6.6:4,tools?5:hero?2.7:1.5),new T.MeshBasicMaterial({map:floor,transparent:true,depthWrite:false}));
 shadow.position.set(0,-.18,end?-1.04:-.48);group.add(shadow);
 const width=tools?6.69:4.08,height=tools?3.46:1.72;
 if(!end){
  box(group,steel,0,0,-.245,width,height,.18,.08);
  box(group,ink,0,0,-.135,width-.1,height-.1,.06);
  box(group,glass,0,0,.016,width,height,.31,.09);
  box(group,tools?ink:glass,0,0,.155,width-.22,height-.22,.08);
  for(const x of [-1,1])for(const y of [-1,1]){
   const screw=new T.Mesh(new T.CylinderGeometry(.066,.066,.04,16),steel);
   screw.rotation.x=Math.PI/2;screw.position.set(x*(width/2-.123),y*(height/2-.123),.18);
   group.add(screw);
   box(group,ink,screw.position.x,screw.position.y,.202,.08,.013,.006);
  }
 }
 if(hero){
  // A continuous spring cable and an illuminated measurement strip on the acrylic edge.
  const path=Array.from({length:580},(_,i)=>{
   const t=i/579,phase=t*178;
   return vec(1.26+10*t+.032*Math.sin(phase),.71+.69*(1-Math.exp(-28*t))+.14*Math.cos(phase),.135*Math.sin(phase));
  });
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),compact?240:480,.084,compact?6:8,false),ink));
  box(group,steel,1.28,.883,.01,.31,.25,.24);
  // Layer edges and small brass PCB traces break up the wide acrylic front.
  for(const sign of [-1,1]){
   box(group,steel,0,sign*.85,.133,3.89,.016,.018);
   box(group,steel,0,sign*.85,-.12,3.89,.016,.013);
   for(let j=0;j<3;j++)box(group,brass,sign*.73,-.57+j*.036,.012,.95,.014,.01);
  }
  const ticks=new T.InstancedMesh(new T.BoxGeometry(.01,.014,.065),steel,70);
  for(let i=0;i<70;i++)ticks.setMatrixAt(i,new T.Matrix4().makeTranslation(-1.725+i*.05,-.86,-.035).scale(vec(1,1,i%5?1:2)));
  group.add(ticks);
  box(group,new T.MeshBasicMaterial({color:0xffbb60}),0,-.864,.075,.15,.01,.042);
 }
 // Fine plastic surface relief; deliberately absent on the small logo keys.
 const grain=tools||compact?null:paint(128,128,c=>{
  // Upload the same grayscale noise as one image instead of thousands of draw calls.
  const pixels=c.createImageData(128,128);
  for(let i=0;i<pixels.data.length;i+=4){
   const value=Math.random()*256;
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;
  }
  c.putImageData(pixels,0,0);
 });
 if(grain)grain.colorSpace=T.NoColorSpace;
 const tops=[0x262424,0xff5107,0xede9df].map(color=>compact?surface(color,.56)
  :new T.MeshStandardMaterial({color,roughness:.56,bumpMap:tools?null:grain,bumpScale:.0018}));
 const parts=Array.from({length:hero?3:tools?keys.length:1},(_,i)=>{
  const base=new T.Group(),slider=new T.Group();
  const x=tools?(i%6-2.5)*1.075:hero?(i-1)*1.185:0;
  const y=tools?(1-Math.floor(i/6))*1.075:0;
  base.position.set(x,y,.19);group.add(base);base.add(slider);
  if(end){base.scale.setScalar(1.25);base.position.z=-.56}
  box(base,glass,0,0,.12,.79,.79,.36,.07);
  box(base,steel,0,0,.015,.74,.74,.048);
  box(base,glass,0,0,.325,.635,.635,.13);
  box(slider,orange,0,0,.31,.325,.325,.38);
  if(!tools){
   box(slider,orange,0,0,.55,.28,.089,.21);
   box(slider,orange,0,0,.55,.089,.28,.21);
   for(const a of [-1,1]){
    box(base,steel,.35*a,0,.18,.052,.72,.22);
    box(base,brass,.235*a,.17,.06,.08,.085,end?.585:.22);
    box(base,glass,0,.39*a,.19,.81,.05,.16);
   }
   const spring=Array.from({length:101},(_,k)=>vec(.236*Math.cos(k*.35),.236*Math.sin(k*.35),.05+k*.003));
   base.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spring),compact?60:100,.014,6,false),brass));
  }
  const w=end?2.12:tools?1.018:1.122,h=end?1.05:w;
  const cap=box(slider,tops[tools?2:end||i===2?1:0],0,0,.72,w,h,.476,.105);
  // Slightly narrower crown and dished top, shared by all keys of the same size.
  const geom=cap.geometry;
  if(!geom.userData.shaped){
   const p=geom.attributes.position;
   for(let k=0;k<p.count;k++){
    const a=1-(p.getZ(k)+.238)*.172;
    p.setXYZ(k,p.getX(k)*a,p.getY(k)*a,p.getZ(k));
   }
   geom.computeVertexNormals();geom.userData.shaped=true;
  }
  const label=paint(end?768:384,384,c=>{
   if(!tools){
     c.fillStyle="#fff2d9";c.font="900 292px Arial";c.textAlign="center";
    if(hero&&i===2){c.beginPath();c.arc(192,192,60,0,2*Math.PI);c.fill()}
    else if(hero)c.fillText(i?"G":"P",192,288);
    else{
     c.font="bold 185px Arial";c.fillText("Enter",280,253);
     c.strokeStyle=c.fillStyle;c.lineWidth=23;c.beginPath();c.moveTo(685,120);c.lineTo(685,215);c.lineTo(541,215);c.moveTo(597,160);c.lineTo(541,215);c.lineTo(597,270);c.stroke();
    }
   }
  },compact?.5:1);
  if(tools){
   const img=new Image(192,192);
   labelImages.push(img);
   img.onload=()=>{
    const c=label.image.getContext("2d")!;
    c.drawImage(img,82,27,220,220);c.font="bold 46px Arial";c.fillStyle="#191817";c.textAlign="center";c.fillText(keys[i].name,192,323,368);
    label.needsUpdate=true;invalidate();
   };
   img.src="/tech/"+keys[i].id+".svg";
  }
  const face=new T.Mesh(new T.PlaneGeometry(w*.8,h*.8),new T.MeshBasicMaterial({map:label,transparent:true,alphaTest:.08}));
  face.position.z=.24;cap.add(face);
  return {base,slider,cap,face,label};
 });
 const ray=new T.Raycaster(),pointer=new T.Vector2(),target=new T.Vector3(),caps=parts.map(p=>p.cap);
 function hit(e:PointerEvent){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera(pointer.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera);
  const picked=ray.intersectObjects(caps,false)[0]?.object;
  return parts.findIndex(p=>p.cap===picked);
 }
 const lit=surface(0xff6a21,.42);
 const related=surface(0xffcc93,.47);
 const pointed=surface(0xffffff,.32);
 let lastW=0,lastH=0,lastDpr=0,samples=0,slow=0,quality=1;
 let warm: "new"|"pending"|"ready"=compact&&renderer.extensions.has("KHR_parallel_shader_compile")?"new":"ready";
 let disposed=false;
 function draw(progress:number,intro:number,tilt:number,hover:number,press:number,travel:number,category:string,selected:number){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h||renderer.getContext().isContextLost())return false;
  const narrow=innerWidth<=768,ratio=w/h;
  const dpr=Math.min(devicePixelRatio,narrow?1.35*quality:1.25,1750/w,narrow?Math.sqrt(590000/(w*h)):Infinity);
  if(w!==lastW||h!==lastH||dpr!==lastDpr){
   renderer.setPixelRatio(dpr);lastDpr=dpr;
   renderer.setSize(w,h,false);lastW=w;lastH=h;
  }
  const focus=hero?ease(progress,.08,.61):0;
  const zoom=hero?ease(progress,.425,.79):0;
  const seat=ease(progress,.18,.78);
  const hitDepth=ease(progress,.4,.58);
  group.rotation.set(hero?-.76+.66*focus:tools?-1.04+.49*seat:-.56-.23*seat,
    (hero?-.19+.17*focus:-.18)+tilt*.105,hero?.205*(1-focus):tools?.12:.21);
  group.position.set(0,hero?-.18:tools?-.25-.98*(1-seat):-.44,0);
  led.position.set(hero?3.9*ease(intro,.56,1)-1.95:0,-.84,.36);
  led.intensity=hero?.65+Math.sin(intro*Math.PI)*1.1:end?.75+seat+Math.max(0,travel)*2.3:.1;
  shadow.material.opacity=end?.22+.52*seat+.22*Math.max(0,travel):tools?.42:.78;
  parts.forEach(({cap,base,slider,face},i)=>{
   const seatKey=hero?ease(intro,.08+i*.13,.6+i*.13):tools?ease(progress,.25+i*.014,.65+i*.014):seat;
   const descend=(1-seatKey)*(hero?(narrow?.79:1.19):tools?1.85:1.07);
   const depression=(press===i?travel*.145:0)+(hero&&i===2?hitDepth*.16:end?ease(progress,.72,.92)*.113:0);
   slider.position.z=-depression+(hover===i&&!end?.055:0)-.073*Math.sin(Math.PI*ease(seatKey,.79,1));
   cap.position.z=(hero?.585:tools?.59:.72)+descend;
   if(tools){
    base.position.z=.19+.88*(1-ease(progress,.08,.51));
    cap.material=i===selected?lit:hover===i?pointed:keys[i].group===category?related:tops[2];
   }
   if(hero&&i===2)face.material.opacity=1-ease(progress,.57,.72);
  });
  // Move the lens to the orange key, then through its printed dot into the product ground.
  const size=hero?Math.max(4.75/(narrow?.92:.542)/ratio,narrow?5.65:4.1):tools?Math.max(8.2/ratio,5.65)+1.85*(1-seat):Math.max(4.14/ratio,4.32);
  const distance=size/(2*Math.tan(14*Math.PI/180));
  if(hero)parts[2].cap.getWorldPosition(target);
  const push=1-.28*ease(progress,.15,.49);
  camera.position.set(target.x*focus,target.y*focus,distance*(hero?push:1)*(1-zoom)+(target.z+.56)*zoom);
  camera.setViewOffset(w,h,hero&& !narrow?-w*.202*(1-focus):0,hero&&narrow?-h*.012:0,w,h);
  if(warm==="new"){
   warm="pending";
   void renderer.compileAsync(scene,camera).catch(()=>{}).then(()=>{
    warm="ready";
    if(!disposed)invalidate();
   });
  }
  if(warm==="pending")return false;
  const started=performance.now();
  renderer.render(scene,camera);
  // Ignore initial shader compilation; reduce the backing buffer only after
  // sustained expensive mobile submissions, never by disabling the scene.
  if(narrow&&++samples>4&&quality===1){
   slow=performance.now()-started>18?slow+1:Math.max(0,slow-1);
   if(slow>=3){quality=.8;invalidate()}
  }
  return renderer.info.render.calls>0&&!renderer.getContext().isContextLost();
 }
 function dispose(){
  disposed=true;
  for(const img of labelImages)img.onload=null;
  scene.traverse(m=>{
   if(m instanceof T.Mesh){
    m.geometry.dispose();m.material.dispose();
    if(m instanceof T.InstancedMesh)m.dispose();
   }
  });
  for(const p of parts)p.label.dispose();
  for(const asset of [grain,env,floor,lit,related,pointed,...tops])asset?.dispose();
  renderer.dispose();
 }
 return {hit,draw,dispose};
}
