import {MathUtils, Vector3, type Mesh, type PerspectiveCamera} from "three";

// Each shot describes a target, lens width, and product attitude in rig units.
type Shot = [at:number, x:number, y:number, width:number, pitch:number, yaw:number, roll:number];
const tracks = {
 macro: [
  [0,-.75,.66,3.1,-.95,-.51,-.35], [.27,-.68,.36,2.35,-1.13,-.29,-.39],
  [.52,-.18,-.26,1.92,-1.01,.32,-.17], [.81,.8,.04,1.14,-.6,.29,.11]
 ],
 story: [
  [0,.04,.76,3.85,-.52,-.23,-.30], [.27,.07,.28,3.1,-.66,-.33,-.29],
  [.52,.49,.04,1.86,-.83,-.36,-.22], [.81,1.06,.06,1.1,-.39,-.22,-.12]
 ],
 orange: [
  [0,.36,.77,3.52,-.62,-.43,.11], [.28,.66,.40,2.58,-.75,-.51,.30],
  [.54,1.02,.09,1.48,-.86,-.39,.21], [.81,1.12,.05,.96,-.43,-.14,.09]
 ],
} satisfies Record<string, Shot[]>;
export type PortraitDirection = keyof typeof tracks;
export const PORTRAIT_DEFAULT: PortraitDirection = "story";

export function readPortraitReview() {
 const host=location.hostname;
 const local=host==="localhost"||host==="127.0.0.1"||/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(host);
 const params=new URLSearchParams(location.search);
 const option=params.get("portrait");
 return {
  direction:local&&option&&Object.hasOwn(tracks,option)?option as PortraitDirection:PORTRAIT_DEFAULT,
  inspect:local&&params.has("inspect"),
 };
}

export function ramp(value:number,start:number,end:number) {
 const t=MathUtils.clamp((value-start)/(end-start),0,1);
 return t*t*(3-2*t);
}

export function portraitShot(direction:PortraitDirection,progress:number):Shot {
 const frames=tracks[direction];
 const next=frames.findIndex(([stop])=>progress<stop);
 if(next<=0)return frames[next===0?0:frames.length-1];
 const a=frames[next-1],b=frames[next];
 // A mostly linear dolly keeps moving between the authored poses.
 const u=(progress-a[0])/(b[0]-a[0]), t=.74*u+.26*ramp(u,0,1);
 return [progress,MathUtils.lerp(a[1],b[1],t),MathUtils.lerp(a[2],b[2],t),MathUtils.lerp(a[3],b[3],t),
  MathUtils.lerp(a[4],b[4],t),MathUtils.lerp(a[5],b[5],t),MathUtils.lerp(a[6],b[6],t)];
}

// This square is strictly inside the rounded crown, not the cap's bounding box.
const HALF=.335, TOP=.238;
export function createFaceCamera(){
 const center=new Vector3(),normal=new Vector3(),up=new Vector3();
 const goal=new Vector3(),eye=new Vector3(),look=new Vector3(),corner=new Vector3();
 const edges=[[-1,-1],[1,-1],[1,1],[-1,1]] as const;
 const quad=edges.map(()=>new Vector3());
 return {
  aim(camera:PerspectiveCamera,cap:Mesh,position:Vector3,target:Vector3,mix:number){
   cap.localToWorld(center.set(0,0,TOP));
   cap.localToWorld(normal.set(0,0,TOP+1)).sub(center).normalize();
   cap.localToWorld(up.set(0,1,TOP)).sub(center).normalize();
   const tan=Math.tan(MathUtils.degToRad(camera.fov/2));
   const distance=.83*HALF/(tan*Math.max(1,camera.aspect));
   goal.copy(center).addScaledVector(normal,distance);
   camera.position.copy(eye.copy(position).lerp(goal,mix));
   camera.up.set(0,1,0).lerp(up,mix).normalize();
   camera.lookAt(look.copy(target).lerp(center,mix));
  },
  measure(camera:PerspectiveCamera,cap:Mesh,width:number,height:number){
   camera.updateMatrixWorld();
   const inFront=edges.every(([x,y],i)=>{
    const world=cap.localToWorld(quad[i].set(x*HALF,y*HALF,TOP));
    if(corner.copy(world).applyMatrix4(camera.matrixWorldInverse).z>=-camera.near)return false;
    world.project(camera);return true;
   });
   if(!inFront)return {covers:false,width:0,height:0,distance:0};
   const contains=(x:number,y:number)=>quad.every((a,i)=>{
    const b=quad[(i+1)%4];
    return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)>=0;
   });
   return {
    covers:edges.every(([x,y])=>contains(x,y)),
    width:Math.round((Math.max(...quad.map(p=>p.x))-Math.min(...quad.map(p=>p.x)))*width/2),
    height:Math.round((Math.max(...quad.map(p=>p.y))-Math.min(...quad.map(p=>p.y)))*height/2),
    distance:Math.round(camera.position.distanceTo(cap.localToWorld(corner.set(0,0,TOP)))*1000)/1000,
   };
  },
 };
}
