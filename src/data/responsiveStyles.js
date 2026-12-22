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

// Clear only one field across common and device overrides; leave other styling intact.
export function clearStyleField(item, commonKey, deviceKey, field) {
  const common = {...item[commonKey]};
  delete common[field];
  const devices = Object.fromEntries(Object.entries(item[deviceKey] || {}).map(([device, groups]) => {
    const remaining = {...groups};
    delete remaining[field];
    return [device, remaining];
  }));
  return {[commonKey]:common, [deviceKey]:devices};
}

// Earlier local drafts used scale and clip-path for the hero as for card images.
// Render those settings inside the hero column without cropping or overflow.
export function normalizeHeroImageStyle(style) {
  if (!style || !style.scale || (style['--editor-image-scale'] && style.scale === '1' && (!style['clip-path'] || style['clip-path'] === 'none'))) return style;
  const factor = Number.parseFloat(style.scale);
  if (!Number.isFinite(factor) || factor <= 0) return style;
  const bounded = Math.min(1.2, Math.max(0.5, factor));
  return {...style, '--editor-image-scale':String(bounded), width:`${Math.min(100,bounded * 88).toFixed(2)}%`, 'max-width':'100%', scale:'1', 'clip-path':'none'};
}

// Set selected properties globally or for one device. Global application clears
// overrides only for those properties, retaining all unrelated settings.
export function patchScopedGroup(item, field, patch, commonKey, deviceKey, scope) {
  if (scope !== 'common') return {[deviceKey]:{...item[deviceKey],[scope]:{...item[deviceKey]?.[scope],[field]:{...item[deviceKey]?.[scope]?.[field],...patch}}}};
  const overrides=Object.fromEntries(Object.entries(item[deviceKey] || {}).map(([device,groups])=>{
    const group={...groups[field]};
    for(const key of Object.keys(patch)) delete group[key];
    return [device,{...groups,[field]:group}];
  }));
  return {[commonKey]:{...item[commonKey],[field]:{...item[commonKey]?.[field],...patch}},[deviceKey]:overrides};
}
export function patchScopedFlat(item, patch, commonKey, deviceKey, scope) {
  if (scope !== 'common') return {[deviceKey]:{...item[deviceKey],[scope]:{...item[deviceKey]?.[scope],...patch}}};
  const overrides=Object.fromEntries(Object.entries(item[deviceKey] || {}).map(([device,styles])=>{
    const next={...styles};
    for(const key of Object.keys(patch)) delete next[key];
    return [device,next];
  }));
  return {[commonKey]:{...item[commonKey],...patch},[deviceKey]:overrides};
}

// Presence is based on persisted override keys, not the last interaction or history.
export const hasStyleOverride=(styles,keys)=>Array.isArray(keys) && keys.some(key=>Object.hasOwn(styles || {},key));
