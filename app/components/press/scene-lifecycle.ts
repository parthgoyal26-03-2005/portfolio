export type ScenePhase="loading"|"ready"|"restoring"|"fallback";

// A context loss is recoverable. Tab visibility alone must never change phase.
export function watchScene(canvas:HTMLCanvasElement,change:(phase:ScenePhase)=>void,wake:(restored?:boolean)=>void){
 let phase:ScenePhase="loading",timer=0,remaining=0,due=0,interested=true;
 function suspend(){
  if(timer){remaining=Math.max(1,due-performance.now());clearTimeout(timer);timer=0}
 }
 function arm(){
  if(!remaining||timer||document.hidden||!interested)return;
  due=performance.now()+remaining;
  timer=window.setTimeout(()=>{timer=0;set("fallback")},remaining);
 }
 function set(next:ScenePhase){
  suspend();remaining=0;
  phase=next;change(next);
 }
 function begin(next:"loading"|"restoring",budget=9000){
  set(next);remaining=budget;arm();
 }
 const lost=(event:Event)=>{
  event.preventDefault();
  if(phase!=="fallback")begin("restoring",6500);
 };
 const restored=()=>{if(phase==="restoring")wake(true)};
 const visibility=()=>{if(document.hidden)suspend();else{arm();wake()}};
 canvas.addEventListener("webglcontextlost",lost);
 canvas.addEventListener("webglcontextrestored",restored);
 document.addEventListener("visibilitychange",visibility);
 return {
  get phase(){return phase},
  begin:()=>begin("loading"),
  interest(near:boolean){interested=near;if(near)arm();else suspend()},
  ready:()=>{if(phase!=="ready"&&phase!=="fallback")set("ready")},
  fallback:()=>set("fallback"),
  dispose(){
   suspend();
   canvas.removeEventListener("webglcontextlost",lost);
   canvas.removeEventListener("webglcontextrestored",restored);
   document.removeEventListener("visibilitychange",visibility);
  },
 };
}
