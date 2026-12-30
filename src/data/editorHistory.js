// Local-only history. Snapshots contain metadata and blob URLs, never image bytes.
export function createEditorHistory(stores, {onChange=()=>{}, group=()=>null, now=()=>Date.now()}={}) {
  const read=()=>Object.fromEntries(Object.entries(stores).map(([key,store])=>[key,store.getSnapshot()]));
  let current=structuredClone(read()), past=[], future=[], restoring=false, batch=false, lastGroup=null, lastTime=0;
  const notify=()=>onChange({canUndo:past.length>0,canRedo:future.length>0});
  const capture=()=>{
    if(restoring)return;
    const next=read();
    if(JSON.stringify(next)===JSON.stringify(current))return;
    const groupKey=group(), time=now();
    if(!batch && !(groupKey && groupKey===lastGroup && (String(groupKey).startsWith('gesture:') || time-lastTime<600))) {
      past.push(current);
      if(past.length>100)past.shift();
    }
    future=[];current=structuredClone(next);lastGroup=groupKey;lastTime=time;
    if(!batch){batch=true;queueMicrotask(()=>{batch=false;});}
    notify();
  };
  const unsubscribe=Object.values(stores).map(store=>store.subscribe(capture));
  const apply=snapshot=>{
    restoring=true;
    try { for(const [key,store] of Object.entries(stores)) store.restore(snapshot[key]); }
    finally {restoring=false;}
    current=structuredClone(read());batch=false;lastGroup=null;notify();
  };
  return {
    undo(){if(!past.length)return false;future.push(current);apply(past.pop());return true;},
    redo(){if(!future.length)return false;past.push(current);apply(future.pop());return true;},
    dispose(){unsubscribe.forEach(stop=>stop());},
    status(){return {canUndo:past.length>0,canRedo:future.length>0};},
  };
}
