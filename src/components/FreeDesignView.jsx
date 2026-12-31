import React, {useRef, useState} from 'react';
import {resolveDesign} from '../data/freeDesign';
import {GalleryVideo} from './GalleryVideo';
import './free-design.css';

export default function FreeDesignView({area,device='desktop',editing=false,selectedId,onSelect,onGesture,onDoubleClick,onDrop,editingTextId,onTextCommit}) {
 const data=resolveDesign(area,device),root=useRef(null),[zoom,setZoom]=useState(null);
 const objects=data.objects || [],height=Math.max(100,Number(data.height)||560),baseWidth=Number(data.width)||1000;
 return <div className={'free-design '+(editing?'is-editing':'')} data-free-design ref={root} style={{aspectRatio:`${baseWidth} / ${height}`,backgroundColor:'transparent',containerType:'inline-size'}} onPointerDown={event=>{if(editing && (event.target===event.currentTarget || event.target.classList.contains('free-design-background')))onSelect?.(null);}} onDragOver={event=>{if(editing && Array.from(event.dataTransfer.types).includes('Files'))event.preventDefault();}} onDrop={event=>{if(editing && event.dataTransfer.files?.length){event.preventDefault();event.stopPropagation();onDrop?.([...event.dataTransfer.files],event,root.current);}}}>
  <div className="free-design-background" style={{backgroundColor:data.background||'#fff',opacity:data.backgroundOpacity??0}} />
  {objects.map(object=>{const selected=editing && selectedId===object.id,style={left:`${object.x/baseWidth*100}%`,top:`${object.y/height*100}%`,width:`${object.width/baseWidth*100}%`,height:`${object.height/height*100}%`,transform:`rotate(${object.rotation||0}deg)`,opacity:object.opacity??1};return <div key={object.id} data-design-object={object.id} className={'free-design-object '+(selected?'is-selected':'')+(object.locked?' is-locked':'')} style={style} onPointerDown={event=>{if(!editing || event.button!==0)return;event.stopPropagation();onSelect?.(object.id);if(!object.locked && !event.target.closest('[data-design-control],textarea,input,button'))onGesture?.(event,object,'move',root.current);}} onDoubleClick={event=>{if(!editing)return;event.preventDefault();event.stopPropagation();onDoubleClick?.(object);}}>
   {object.type==='image'||(object.type==='sticker' && object.url)?<img src={object.url} alt={object.alt||''} draggable="false" style={{objectFit:object.crop?'cover':'contain',objectPosition:`${object.cropX??50}% ${object.cropY??50}%`}} onClick={!editing?()=>setZoom(object.url):undefined}/>:null}
   {object.type==='sticker' && !object.url && <div className="free-design-sticker">{object.text||'★'}</div>}
   {object.type==='shape' && <div className="free-design-shape" style={{background:object.fill||'#a78bda',border:`${object.strokeWidth??2}px solid ${object.stroke||'#573c77'}`,borderRadius:object.shape==='circle'?'50%':'0'}}/>}
   {object.type==='text' && editing && editingTextId===object.id ? <textarea data-design-control autoFocus className="free-design-text" defaultValue={object.text} onPointerDown={event=>event.stopPropagation()} onBlur={event=>onTextCommit?.(object.id,event.target.value)} /> : object.type==='text' && <div className="free-design-text" style={{fontFamily:object.fontFamily,fontSize:`max(18px, ${(object.fontSize||32)/10}cqw)`,fontWeight:object.fontWeight,color:object.color,textAlign:object.textAlign,lineHeight:object.lineHeight,letterSpacing:`${(object.letterSpacing||0)/10}cqw`,background:object.textBackground||'transparent',whiteSpace:'pre-wrap'}}>{object.text}</div>}
   {object.type==='video' && object.url && <GalleryVideo url={object.url} editing={false}/>}
   {editing && ['video','audio'].includes(object.type) && <button type="button" data-design-control className="free-design-media-handle" onPointerDown={event=>{event.stopPropagation();onSelect?.(object.id);if(!object.locked)onGesture?.(event,object,'move',root.current);}}>이동 · 선택</button>}
   {object.type==='audio' && object.url && <audio controls preload="metadata" src={object.url}/>}
   {selected && !object.locked && ['nw','n','ne','e','se','s','sw','w'].map(direction=><button key={direction} data-design-control data-design-resize={direction} className={'free-design-handle handle-'+direction} aria-label={'크기 조절 '+direction} onPointerDown={event=>{event.stopPropagation();onGesture?.(event,object,direction,root.current);}}/>)}
  </div>})}
  {zoom && <div className="free-design-lightbox" role="dialog" aria-modal="true" onClick={()=>setZoom(null)} onKeyDown={event=>{if(event.key==='Escape')setZoom(null);}}><button type="button" onClick={()=>setZoom(null)}>닫기</button><img src={zoom} alt="확대된 이미지"/></div>}
 </div>;
}
