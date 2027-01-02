import s from "./press.module.css";

export function SceneStatus(){
 return <span className={s.sceneStatus} role="status">
  <i aria-hidden="true"/><span data-scene-load="">Preparing 3D</span><span data-scene-recover="">Restoring 3D</span>
 </span>;
}
