import {useEffect, useRef, useState} from "react";

const quiet = "(prefers-reduced-motion: reduce), (max-width: 850px)";
export default function LiftArtwork(){
  const video=useRef(null);
  const [paused,setPaused]=useState(()=>matchMedia(quiet).matches||!!navigator.connection?.saveData);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const node=video.current;
    const preference=matchMedia(quiet);
    const stop=()=>{if(preference.matches)setPaused(true);};
    const sync=()=>{
      if(paused||document.hidden){node.pause();return;}
      node.play().catch(error=>{if(error.name!=="AbortError")setPaused(true);});
    };
    document.addEventListener("visibilitychange",sync);
    preference.addEventListener("change",stop);
    sync();
    return ()=>{
      document.removeEventListener("visibilitychange",sync);
      preference.removeEventListener("change",stop);
      node.pause();
    };
  },[paused]);
  return <div className="lift-artwork film" data-paused={paused}>
    <video ref={video} muted playsInline loop preload="none" poster="/strength.webp"
      aria-hidden="true" src="/strength.mp4" onError={()=>{setFailed(true);setPaused(true);}}/>
    {!failed&&<button type="button" aria-label={paused?"Play motion":"Pause motion"} onClick={()=>setPaused(v=>!v)}>
      <i aria-hidden="true" className={paused?"ti ti-player-play":"ti ti-player-pause"}/>
    </button>}
  </div>;
}
