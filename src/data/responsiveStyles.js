import { useLayoutEffect, useState } from 'react';

// Use the rendered document's viewport, including the editor's iframe.
export function usePreviewDevice(root) {
  const [device,setDevice]=useState('desktop');
  useLayoutEffect(()=>{
    const view=root.current?.ownerDocument.defaultView;
    if(!view)return;
    const update=()=>setDevice(view.innerWidth<=760?'mobile':view.innerWidth<=1024?'tablet':'desktop');
    update();
    view.addEventListener('resize',update);
    return()=>view.removeEventListener('resize',update);
  },[]);
  return device;
}
export const resolvedFieldStyles=(common,deviceStyles,device)=>({
  ...(common || {}),
  ...(deviceStyles?.[device] || {}),
});
export function resolveStyleGroups(common,deviceStyles,device){
  const overrides=deviceStyles?.[device] || {};
  const fields=new Set([...Object.keys(common || {}),...Object.keys(overrides)]);
  return Object.fromEntries([...fields].map(field=>[field,{...common?.[field],...overrides[field]}]));
}
