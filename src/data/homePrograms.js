export const defaultHomePrograms = [
  {id:'jini-luckybox',name:'지니 럭키박스',category:'참여형 게임',description:'강의와 행사에 재미를 더하는 참여형 게임 프로그램',status:null,iconUrl:null},
  {id:'scene-gyeol',name:'씬결',category:'영상 편집',description:'쉽고 편리한 영상 편집 프로그램',status:null,iconUrl:null},
  {id:'jini-tts',name:'JINI TTS',category:'AI 음성',description:'AI 음성 생성 프로그램',status:null,iconUrl:null},
  {id:'autoflow',name:'AUTOFLOW',category:'업무 자동화',description:'정리수납 업무 관리 및 자동화 프로그램',status:null,iconUrl:null},
];

export function orderHomePrograms(items) {
  return items.map((item,index)=>({item,index})).sort((a,b)=>(a.item.homeOrder ?? a.index)-(b.item.homeOrder ?? b.index) || a.index-b.index).map(({item})=>item);
}
export function createHomeProgramStore() {
  let items=structuredClone(defaultHomePrograms);
  const listeners=new Set();
  const set=next=>{items=next;listeners.forEach(listener=>listener());};
  return {
    getSnapshot:()=>items,
    subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);},
    update:(id,patch)=>set(items.map(item=>item.id===id?{...item,...patch}:item)),
    add:sourceId=>{
      const source=items.find(item=>item.id===sourceId)||defaultHomePrograms[0];
      const copy=structuredClone(source);
      copy.id=crypto.randomUUID();
      copy.visible=true;
      if (!sourceId) {copy.name='새 카드 제목';copy.description='설명을 입력하세요.';}
      // New cards and default-link clones resolve to their own detail page.
      // Explicit custom links are preserved when duplicating.
      if (!sourceId || source.href == null) delete copy.href;
      set([...items,copy]);
      return copy.id;
    },
    remove:id=>set(items.filter(item=>item.id!==id)),
    move:(id,targetId,after=false)=>{
      const item=items.find(entry=>entry.id===id);
      if(!item||id===targetId||!items.some(entry=>entry.id===targetId)) return;
      const next=items.filter(entry=>entry.id!==id);
      const index=next.findIndex(entry=>entry.id===targetId);
      next.splice(index+(after?1:0),0,item);
      set(next);
    },
    moveHome:(id,targetId,after=false)=>{
      const ordered=orderHomePrograms(items), item=ordered.find(entry=>entry.id===id);
      if(!item || id===targetId || !ordered.some(entry=>entry.id===targetId)) return;
      const next=ordered.filter(entry=>entry.id!==id), index=next.findIndex(entry=>entry.id===targetId);
      next.splice(index+(after?1:0),0,item);
      const positions=new Map(next.map((entry,i)=>[entry.id,i]));
      set(items.map(entry=>({...entry,homeOrder:positions.get(entry.id)})));
    },
    restore:snapshot=>set(structuredClone(snapshot)),
    reset:()=>set(structuredClone(defaultHomePrograms)),
  };
}
