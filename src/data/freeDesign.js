// Serializable, page-independent layout model. Coordinates use a 1000-unit canvas.
export const DESIGN_WIDTH = 1000;
export const DESIGN_TYPES = ['image','text','video','audio','sticker','shape'];
const uid=()=>crypto.randomUUID();
const limit=(n,min,max)=>Math.min(max,Math.max(min,Number.isFinite(Number(n))?Number(n):min));
export const createDesignArea=()=>({version:1,width:DESIGN_WIDTH,height:560,background:'#ffffff',backgroundOpacity:0,objects:[],deviceOverrides:{}});
export function createDesignObject(type,patch={}){
 if(!DESIGN_TYPES.includes(type)) throw new Error('지원하지 않는 디자인 요소입니다.');
 return {id:uid(),type,x:80,y:60,width:type==='audio'?360:type==='video'?320:240,height:type==='audio'?56:type==='video'?180:160,rotation:0,opacity:1,locked:false,...(type==='text'?{text:'글자를 입력하세요',fontSize:32,fontFamily:'Pretendard',fontWeight:700,color:'#333333',textAlign:'left',lineHeight:1.5,letterSpacing:0}:{}),...(type==='shape'?{shape:'rectangle',fill:'#a78bda',stroke:'#573c77',strokeWidth:2}:{}),...patch};
}
export function resolveDesign(area,device='desktop'){
 const overrides=area.deviceOverrides?.[device] || {};
 return {...area,...(overrides.area || {}),objects:(area.objects || []).map(item=>({...item,...overrides.objects?.[item.id]}))};
}
export function patchDesignContent(area,id,patch){
 return {...area,objects:(area.objects || []).map(item=>item.id===id?{...item,...patch}:item)};
}
export function patchDesignObject(area,id,patch,scope='common'){
 if(!(area.objects || []).some(item=>item.id===id))return area;
 if(scope!=='common')return {...area,deviceOverrides:{...area.deviceOverrides,[scope]:{...area.deviceOverrides?.[scope],objects:{...area.deviceOverrides?.[scope]?.objects,[id]:{...area.deviceOverrides?.[scope]?.objects?.[id],...patch}}}}};
 const deviceOverrides=Object.fromEntries(Object.entries(area.deviceOverrides || {}).map(([device,settings])=>{const item={...settings.objects?.[id]};for(const key of Object.keys(patch))delete item[key];return [device,{...settings,objects:{...settings.objects,[id]:item}}];}));
 return {...area,objects:area.objects.map(item=>item.id===id?{...item,...patch}:item),deviceOverrides};
}
export function resetDesignObjectOverrides(area,id,device,keys){
 const settings=area.deviceOverrides?.[device];if(!settings?.objects?.[id])return area;
 const target={...settings.objects[id]};for(const key of keys)delete target[key];
 return {...area,deviceOverrides:{...area.deviceOverrides,[device]:{...settings,objects:{...settings.objects,[id]:target}}}};
}
export function moveDesignLayer(area,id,action){
 const objects=[...(area.objects || [])],index=objects.findIndex(item=>item.id===id);if(index<0)return area;
 const target=action==='front'?objects.length-1:action==='back'?0:action==='forward'?Math.min(index+1,objects.length-1):action==='backward'?Math.max(index-1,0):index;
 objects.splice(target,0,objects.splice(index,1)[0]);return {...area,objects};
}
export function duplicateDesignObject(area,id){
 const index=area.objects.findIndex(item=>item.id===id);if(index<0)return area;
 const original=area.objects[index],copy={...structuredClone(original),id:uid(),x:original.x+20,y:original.y+20};
 const objects=[...area.objects];objects.splice(index+1,0,copy);
 const deviceOverrides=Object.fromEntries(Object.entries(area.deviceOverrides || {}).map(([device,settings])=>[device,{...settings,objects:{...settings.objects,...(settings.objects?.[id]?{[copy.id]:{...structuredClone(settings.objects[id]),...(settings.objects[id].x!==undefined?{x:settings.objects[id].x+20}:{}),...(settings.objects[id].y!==undefined?{y:settings.objects[id].y+20}:{})}}:{})}}]));
 return {...area,objects,deviceOverrides};
}
export function resizeDesignObject(item,dx,dy,aspectLocked=true){
 const minWidth=aspectLocked?Math.max(20,20*item.width/item.height):20;
 const width=limit(item.width+dx,minWidth,DESIGN_WIDTH*2),height=aspectLocked?width*item.height/item.width:limit(item.height+dy,20,4000);
 return {width,height};
}
export function moveGalleryBlock(item,sourceSection,sourceId,targetSection,targetId,after=false){
 if(!item || sourceId===targetId)return null;
 const sections=item.detail?.sections || [],source=sections.find(section=>section.id===sourceSection),target=sections.find(section=>section.id===targetSection);
 const entry=source?.elements?.find(element=>element.id===sourceId);
 if(!entry || !target?.elements?.some(element=>element.id===targetId))return null;
 const next=sections.map(section=>section.id===sourceSection?{...section,elements:section.elements.filter(element=>element.id!==sourceId)}:section).map(section=>{
  if(section.id!==targetSection)return section;
  const elements=[...section.elements],index=elements.findIndex(element=>element.id===targetId);elements.splice(index+(after?1:0),0,entry);return {...section,elements};
 });
 const oldPrefix=`detail:${sourceSection}:${sourceId}:`,newPrefix=`detail:${targetSection}:${sourceId}:`;
 const moveStyles=fields=>Object.fromEntries(Object.entries(fields || {}).map(([key,value])=>[key.startsWith(oldPrefix)?newPrefix+key.slice(oldPrefix.length):key,value]));
 return {detail:{...item.detail,sections:next},fieldStyles:moveStyles(item.fieldStyles),deviceFieldStyles:Object.fromEntries(Object.entries(item.deviceFieldStyles || {}).map(([device,fields])=>[device,moveStyles(fields)]))};
}

// The visual bottom of rotated objects must stay inside the area.
export function minimumDesignHeight(area,scope='common',device='desktop') {
 const devices=scope==='common'?['desktop','tablet','mobile']:[device];
 return Math.max(100,...devices.flatMap(name=>resolveDesign(area,name).objects.map(item=>{
  const angle=(Number(item.rotation)||0)*Math.PI/180,half=(Math.abs(Math.sin(angle))*item.width+Math.abs(Math.cos(angle))*item.height)/2;
  return Math.ceil(item.y+item.height/2+half);
 })));
}
// Keep every nonzero alpha pixel, including translucent shadows and antialiased edges.
export function alphaBounds(rgba,width,height){
 let left=width,top=height,right=-1,bottom=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]>0){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 return right<0?null:{x:left/width,y:top/height,width:(right-left+1)/width,height:(bottom-top+1)/height};
}

// Replace a video's source and fit its frame to its native aspect in every layout.
export function setDesignVideoSource(area,id,url,aspect){
 const source=(area.objects||[]).find(item=>item.id===id);
 if(!source || source.type!=='video')return area;
 const valid=Number.isFinite(aspect)&&aspect>0;
 const fit=(item,height)=>{if(!valid)return {};const width=Math.max(1,Math.min(item.width,DESIGN_WIDTH-item.x,Math.max(1,height-item.y)*aspect));return {width,height:width/aspect};};
 const base={...source,url,...fit(source,area.height)};
 const deviceOverrides=Object.fromEntries(Object.entries(area.deviceOverrides||{}).map(([device,settings])=>{
  const override=settings.objects?.[id];if(!override)return [device,settings];
  const resolved=resolveDesign(area,device),item=resolved.objects.find(entry=>entry.id===id);
  return [device,{...settings,objects:{...settings.objects,[id]:{...override,...fit(item,resolved.height)}}}];
 }));
 return {...area,objects:area.objects.map(item=>item.id===id?base:item),deviceOverrides};
}
