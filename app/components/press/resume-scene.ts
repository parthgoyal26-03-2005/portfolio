import {
  BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry,
  Scene, SRGBColorSpace, Texture, WebGLRenderer,
} from "three";

export function createResumeRig(canvas:HTMLCanvasElement,image:HTMLImageElement){
  const handheld=matchMedia("(max-width:768px)").matches;
  const options:WebGLContextAttributes={alpha:true,antialias:!handheld||devicePixelRatio<2,powerPreference:"low-power"};
  const context=canvas.getContext("webgl2",options) as WebGL2RenderingContext|null;
  if(!context)throw new Error("WebGL 2 unavailable");
  const renderer=new WebGLRenderer({canvas,context,...options});
  const scene=new Scene(),camera=new PerspectiveCamera(32,1,.1,35),holder=new Group();
  const pageWidth=2.45,pageHeight=pageWidth*image.naturalHeight/image.naturalWidth;
  const cover=new Texture(image);cover.colorSpace=SRGBColorSpace;cover.needsUpdate=true;
  const page=new Mesh(new PlaneGeometry(pageWidth,pageHeight),new MeshBasicMaterial({map:cover}));
  const backing=new Mesh(new BoxGeometry(pageWidth+.14,pageHeight+.14,.10),new MeshBasicMaterial({color:0x44403d}));
  const accent=new Mesh(new BoxGeometry(.28,.19,.08),new MeshBasicMaterial({color:0xff5a2a}));
  page.position.z=.053;accent.position.set(pageWidth/2-.06,pageHeight/2+.085,.042);
  holder.add(backing,page,accent);scene.add(holder);
  let width=0,height=0;
  return {
    draw(x:number,y:number){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h||renderer.getContext().isContextLost())return false;
      if(w!==width||h!==height){
        renderer.setPixelRatio(Math.min(window.devicePixelRatio,handheld?1.25:1.5));
        renderer.setSize(w,h,false);width=w;height=h;
        camera.aspect=w/h;
        camera.position.z=Math.max(pageHeight+.67,(pageWidth+.55)/camera.aspect)/(2*Math.tan(16*Math.PI/180));
        camera.updateProjectionMatrix();
      }
      holder.rotation.set(-.105+y*.28,-.19+x*.43,.055);
      renderer.render(scene,camera);
      return renderer.info.render.calls>0&&!renderer.getContext().isContextLost();
    },
    dispose(){
      [page,backing,accent].forEach(({geometry,material})=>{geometry.dispose();material.dispose()});
      cover.dispose();renderer.dispose();
    },
  };
}
