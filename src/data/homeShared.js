export const defaultHomeShared={
  header:{
    brand:'JT WITH',href:'/',
    nav:[
      {id:'home',href:'/',label:'홈'},
      {id:'class',href:'/class',label:'지니튜터 클래스'},
      {id:'apps',href:'/apps',label:'앱 & 프로그램'},
      {id:'digital',href:'/digital',label:'디지털 콘텐츠'},
      {id:'gallery',href:'/gallery',label:'크리에이티브 갤러리'},
      {id:'about',href:'/about',label:'JT 소개'},
    ],
    shortcuts:[
      {id:'account',href:'/account',label:'로그인 / 마이페이지'},
      {id:'admin',href:'/admin',label:'관리자'},
    ],
  },
  footer:{
    brand:'JT WITH',href:'/',description:'당신의 일상에 작은 가능성을 더합니다.',
    links:[
      {id:'about',href:'/about',label:'JT 소개'},
      {id:'class',href:'/class',label:'지니튜터 클래스'},
      {id:'admin',href:'/admin',label:'관리자'},
    ],
    copyright:'© 2026 JT WITH. All rights reserved.',
    sectionStyle:{},textColor:null,lineColor:null,
  },
  fieldStyles:{},
};
export function createHomeSharedStore(){
  let value=structuredClone(defaultHomeShared);
  const listeners=new Set();
  const set=next=>{value=next;listeners.forEach(listener=>listener());};
  return {
    getSnapshot:()=>value,
    subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);},
    updateSection:(section,patch)=>set({...value,[section]:{...value[section],...patch}}),
    updateFieldStyle:(id,patch)=>set({...value,fieldStyles:{...value.fieldStyles,[id]:{...value.fieldStyles?.[id],...patch}}}),
    updateStylePatch:patch=>set({...value,...patch}),
    updateLink:(section,id,patch)=>{
      if(id==='admin' && Object.hasOwn(patch,'href') && patch.href!=='/admin') patch={...patch,href:'/admin'};
      const shortcuts=value.header.shortcuts || defaultHomeShared.header.shortcuts;
      const key=section==='header'?(shortcuts.some(link=>link.id===id)?'shortcuts':'nav'):'links';
      const links=value[section][key] || shortcuts;
      set({...value,[section]:{...value[section],[key]:links.map(link=>link.id===id?{...link,...patch}:link)}});
    },
    addFooterLink:afterId=>{
      const links=[...value.footer.links],index=links.findIndex(link=>link.id===afterId);
      links.splice(index<0?links.length:index+1,0,{id:crypto.randomUUID(),label:'새 메뉴',href:''});
      set({...value,footer:{...value.footer,links}});
    },
    removeFooterLink:id=>{if(id==='admin') return;set({...value,footer:{...value.footer,links:value.footer.links.filter(link=>link.id!==id)}});},
    moveFooterLink:(id,direction)=>{
      const links=[...value.footer.links],index=links.findIndex(link=>link.id===id),next=index+direction;
      if(index<0||next<0||next>=links.length)return;
      [links[index],links[next]]=[links[next],links[index]];
      set({...value,footer:{...value.footer,links}});
    },
    restore:snapshot=>set(structuredClone(snapshot)),
    reset:()=>set(structuredClone(defaultHomeShared)),
  };
}
