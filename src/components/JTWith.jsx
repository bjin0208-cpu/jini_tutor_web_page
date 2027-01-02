import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Menu, X, Layers3, BookOpen, Sparkles, UserRound, LayoutGrid, FolderOpen, Play, ArrowUpRight, MonitorPlay, Palette, AudioLines, Clapperboard, Gift } from 'lucide-react';
import './jt-with.css';
import { GalleryVideo } from './GalleryVideo';
import { defaultHomeHero } from '../data/homeHero';
import { defaultHomeCategories } from '../data/homeCategories';
import { defaultHomePrograms, orderHomePrograms } from '../data/homePrograms';
import { defaultDigitalItems, defaultDigitalCategories } from '../data/digitalContent';
import { defaultGalleryCategories } from '../data/galleryContent';
import { getDetailSections } from '../data/programDetails';
import { defaultHomeBrand } from '../data/homeBrand';
import { defaultHomeShared } from '../data/homeShared';
import { usePreviewDevice, resolvedFieldStyles, resolveStyleGroups, normalizeHeroImageStyle } from '../data/responsiveStyles';
import { defaultHomeSections } from '../data/homeSections';
import { richTextHtml } from '../data/richText';

const EditorMode = React.createContext(false);
const DesignEditorContext=React.createContext(null);
const FreeDesignView=React.lazy(()=>import('./FreeDesignView'));
const FreeDesignEditor=React.lazy(()=>import('./FreeDesignEditor'));
const statusLabels = { development: '개발 중', beta: '베타 테스트', upcoming: '출시 예정', released: '정식 출시' };
const programs = [
  { name: '지니 럭키박스', category: 'INTERACTIVE APP', desc: '두근거리는 순간을 만드는 인터랙티브 경험', Icon: Gift, tone: 'lilac' },
  { name: 'AUTOFLOW', category: 'AUTOMATION', desc: '반복되는 일의 흐름을 더 간결하게', Icon: Layers3, tone: 'blue' },
  { name: '씬결', category: 'CREATIVE TOOL', desc: '이야기와 장면을 연결하는 창작 도구', Icon: Clapperboard, tone: 'peach' },
  { name: 'JINI TTS', category: 'AUDIO TOOL', desc: '텍스트에 목소리를 더하는 오디오 도구', Icon: AudioLines, tone: 'mint' },
];
// A local catalogue for this initial screen; the same fields can later come from the admin backend.
const programIds = Object.fromEntries(defaultHomePrograms.map(program => [program.name, program.id]));
function IconArt({Icon,tone='lilac',large=false}) { return <div className={`jt-art ${tone} ${large?'large':''}`} aria-hidden="true"><div className="jt-art-orbit"/><div className="jt-art-tile"><Icon strokeWidth={1.45}/></div><span className="jt-art-dot"/></div>; }
const getDefaultShared=()=>defaultHomeShared;
function useShared(store){return useSyncExternalStore(store?.subscribe || noHeroSubscription,store?.getSnapshot || getDefaultShared,getDefaultShared);}
function html(value){return {__html:richTextHtml(value)};}
function useSharedStyles(root,styles){
  const previous=useRef({});
  useLayoutEffect(()=>{
    for(const element of root.current?.querySelectorAll('[data-shared-style]') || []){
      const id=element.dataset.sharedStyle;
      for(const property of Object.keys(previous.current[id] || {})) element.style.removeProperty(property);
      for(const [property,value] of Object.entries(styles?.[id] || {})) element.style.setProperty(property,value,'important');
    }
    previous.current=styles || {};
  },[styles]);
}
function SiteHeader({path,sharedStore}) {
  const [menu,setMenu]=useState(false), shared=useShared(sharedStore),root=useRef(null);
  const device=usePreviewDevice(root);
  const styles=useMemo(()=>resolveStyleGroups(shared.fieldStyles,shared.deviceFieldStyles,device),[shared.fieldStyles,shared.deviceFieldStyles,device]);
  useSharedStyles(root,styles);
  const shortcuts=shared.header.shortcuts || defaultHomeShared.header.shortcuts;
  return <header ref={root} className="jt-header"><div className="jt-header-inner"><a className="jt-logo" data-shared-link="header-brand" href={shared.header.href || undefined}><span className="jt-logo-mark">jt<span>·</span></span><span>{shared.header.brand}<small>CREATE YOUR EVERYDAY</small></span></a><nav className={`jt-nav ${menu?'open':''}`} aria-label="주 메뉴">{shared.header.nav.map(({id,href,label})=><a key={id} data-shared-link={`header-${id}`} data-shared-style={`header-${id}`} href={href || undefined} aria-current={path===href?'page':undefined}><span data-shared-label dangerouslySetInnerHTML={html(label)}/></a>)}{shortcuts.map(({id,href,label})=><a key={id} className="jt-mobile-link" data-shared-link={`header-${id}`} data-shared-style={`header-${id}`} href={href || undefined}><span data-shared-label dangerouslySetInnerHTML={html(label)}/></a>)}</nav><div className="jt-header-actions">{shortcuts.map(({id,href,label})=><a key={id} data-shared-link={`header-${id}`} data-shared-style={`header-${id}`} href={href || undefined}>{id==='account'&&<><UserRound size={16}/>{' '}</>}<span data-shared-label dangerouslySetInnerHTML={html(label)}/></a>)}</div><button className="jt-menu-button" onClick={()=>setMenu(!menu)} aria-label={menu?'메뉴 닫기':'메뉴 열기'} aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></div></header>;
}
function Footer({sharedStore}){
  const shared=useShared(sharedStore),footer=shared.footer,root=useRef(null);
  const device=usePreviewDevice(root);
  const styles=useMemo(()=>resolveStyleGroups(shared.fieldStyles,shared.deviceFieldStyles,device),[shared.fieldStyles,shared.deviceFieldStyles,device]);
  const sectionStyle=resolvedFieldStyles(footer.sectionStyle,footer.deviceSectionStyles,device);
  const theme={textColor:footer.textColor,lineColor:footer.lineColor,...footer.deviceTheme?.[device]};
  useSharedStyles(root,styles);
  useLayoutEffect(()=>{
    for(const element of root.current?.querySelectorAll('a,p,small,span') || []){
      if(theme.textColor) element.style.setProperty('color',styles?.[element.closest('[data-shared-style]')?.dataset.sharedStyle]?.color || theme.textColor,'important');
      else if(!styles?.[element.closest('[data-shared-style]')?.dataset.sharedStyle]?.color) element.style.removeProperty('color');
    }
  },[theme.textColor,styles,footer.links]);
  return <footer ref={root} className="jt-footer" data-shared-section="footer" style={{...sectionStyle,...(theme.lineColor?{borderTop:`1px solid ${theme.lineColor}`}:{})}}><div><a href={footer.href || undefined} data-shared-link="footer-brand" className="jt-footer-logo">{footer.brand}<span>.</span></a><p data-shared-field="footer-description" data-shared-style="footer-description"><span data-shared-text dangerouslySetInnerHTML={html(footer.description)}/></p></div><div className="jt-footer-links">{footer.links.map(link=><a key={link.id} data-shared-link={`footer-${link.id}`} data-shared-style={`footer-${link.id}`} href={link.href || undefined}><span data-shared-label dangerouslySetInnerHTML={html(link.label)}/></a>)}</div><small data-shared-field="footer-copyright" data-shared-style="footer-copyright"><span data-shared-text dangerouslySetInnerHTML={html(footer.copyright)}/></small></footer>;
}
function SectionHeading({eyebrow,title,desc,href}){return <div className="jt-section-heading"><div><span className="jt-eyebrow">{eyebrow}</span><h2 data-section-field="title" data-section-style="title"><span data-shared-text dangerouslySetInnerHTML={html(title)}/></h2><p data-section-field="description" data-section-style="description"><span data-shared-text dangerouslySetInnerHTML={html(desc)}/></p></div>{href&&<a className="jt-text-link" href={href}>전체 보기 <ArrowRight size={16}/></a>}</div>}

const noHeroSubscription = () => () => {};
const getDefaultHero = () => defaultHomeHero;
function HomeHero({ heroStore }) {
  const hero = useSyncExternalStore(heroStore?.subscribe || noHeroSubscription, heroStore?.getSnapshot || getDefaultHero, getDefaultHero);
  const root = useRef(null);
  const device=usePreviewDevice(root);
  const styles=useMemo(()=>{const result=resolveStyleGroups(hero.styles || defaultHomeHero.styles,hero.deviceStyles,device);return {...result,image:normalizeHeroImageStyle(result.image)};},[hero.styles,hero.deviceStyles,device]);
  const previousStyles = useRef({});
  const heroScale=Number.parseFloat(styles.image?.['--editor-image-scale']) || 1;
  const expanded=heroScale > 1 / 0.88;
  const share=Math.min(0.528,0.44 * heroScale);
  const extra=Math.max(0,0.88 * heroScale - 1) * 100;
  useLayoutEffect(() => {
    for (const field of ['overline', 'title', 'description', 'image', 'button-primary', 'button-secondary']) {
      const element = root.current?.querySelector(`[data-hero-style="${field}"]`);
      if (!element) continue;
      for (const property of Object.keys(previousStyles.current[field] || {})) element.style.removeProperty(property);
      for (const [property, value] of Object.entries(styles[field] || {})) element.style.setProperty(property, value, 'important');
    }
    previousStyles.current = styles;
  }, [styles]);
  return <section ref={root} className="jt-hero" data-hero-expanded={expanded ? "true" : undefined} style={{...(hero.backgroundImage ? {backgroundImage: `url("${hero.backgroundImage}")`} : {}), ...(expanded ? {"--hero-copy-fr":`${1-share}fr`,"--hero-scene-fr":`${share}fr`,"--hero-scene-extra":`${extra}%`,"--hero-scene-offset":`${-extra/2}%`} : {})}}><div className="jt-hero-copy"><div className="jt-pill"><span/> A LITTLE MORE POSSIBLE</div><p className="jt-overline" data-hero-field="overline" data-hero-style="overline"><span data-shared-text dangerouslySetInnerHTML={html(hero.overline || defaultHomeHero.overline)}/></p><h1 data-hero-field="title" data-hero-style="title"><span data-shared-text dangerouslySetInnerHTML={html(hero.title)}/></h1><p className="jt-hero-desc" data-hero-field="description" data-hero-style="description"><span data-shared-text dangerouslySetInnerHTML={html(hero.description)}/></p><div className="jt-hero-buttons"><a href={hero.buttons.primary.href || undefined} data-hero-button="primary" data-hero-style="button-primary" className="jt-primary">{hero.buttons.primary.label} <ArrowRight size={17}/></a><a href={hero.buttons.secondary.href || undefined} data-hero-button="secondary" data-hero-style="button-secondary" className="jt-secondary">{hero.buttons.secondary.label} <ArrowUpRight size={16}/></a></div><div className="jt-hero-note"><span>✦</span> 좋은 아이디어는 일상을 조금 더 특별하게 만듭니다.</div></div><div className="jt-hero-scene"><img data-hero-style="image" className="jt-hero-feature-image" src={hero.image.src} alt={hero.image.alt} /></div><div className="jt-hero-index">01 / 04 <span/></div></section>;
}
const getDefaultCategories = () => defaultHomeCategories;
function CategoryCard({item}) {
  const editing=React.useContext(EditorMode);
  const root=useRef(null);
  const previous=useRef({});
  const device=usePreviewDevice(root);
  const styles=useMemo(()=>resolveStyleGroups(item.fieldStyles,item.deviceFieldStyles,device),[item.fieldStyles,item.deviceFieldStyles,device]);
  const cardStyle=resolvedFieldStyles(item.cardStyle,item.deviceCardStyles,device);
  useLayoutEffect(()=>{
    for(const field of ['title','subtitle','desc','label','image']) {
      const element=root.current?.querySelector(`[data-category-style="${field}"]`);
      if(!element) continue;
      for(const property of Object.keys(previous.current[field] || {})) element.style.removeProperty(property);
      for(const [property,value] of Object.entries(styles[field] || {})) element.style.setProperty(property,value,'important');
    }
    previous.current=styles;
  },[styles]);
  const text = value => <span data-shared-text dangerouslySetInnerHTML={html(value)}/>;
  return <a ref={root} className="jt-explore-card" data-category-id={item.id} href={item.href || undefined} style={{...cardStyle,display:item.visible===false?'none':undefined}}><div className="jt-card-top"><span data-category-field="label" data-category-style="label">{text(item.label)}</span></div><div className="jt-category-image"><img data-category-style="image" src={item.image} alt="" width="1536" height="1024" loading="lazy" decoding="async" /></div><div className="jt-card-body"><span data-category-field="subtitle" data-category-style="subtitle">{text(item.subtitle)}</span><h3 data-category-field="title" data-category-style="title">{text(item.title)}</h3><p data-category-field="desc" data-category-style="desc">{text(item.desc)}</p><div className="jt-card-arrow">{editing && <span className="jt-card-edit-icon" data-card-pencil="category" role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.currentTarget.click();}}} title="카드 편집" aria-label="카드 편집">✎</span>}<span data-card-navigate="true" role={editing ? "button" : undefined} tabIndex={editing ? 0 : undefined} onKeyDown={editing ? e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.currentTarget.click();}} : undefined} aria-label={editing ? "연결된 페이지 편집" : undefined}><ArrowUpRight size={18}/></span></div></div></a>;
}
const getDefaultSections=()=>defaultHomeSections;
function useSectionPresentation(root,section){
  const device=usePreviewDevice(root),previous=useRef({});
  const styles=useMemo(()=>resolveStyleGroups(section.styles,section.deviceStyles,device),[section.styles,section.deviceStyles,device]);
  useLayoutEffect(()=>{
    for(const field of ['title','description','catalogTitle','catalogDescription']){
      const element=root.current?.querySelector(`[data-section-style="${field}"]`);
      if(!element)continue;
      for(const property of Object.keys(previous.current[field] || {})) element.style.removeProperty(property);
      for(const [property,value] of Object.entries(styles[field] || {})) element.style.setProperty(property,value,'important');
    }
    previous.current=styles;
  },[styles]);
  return {...resolvedFieldStyles(section.sectionStyle,section.deviceSectionStyles,device),display:section.visible===false?'none':undefined};
}
function Categories({ categoryStore, sectionsStore }) {
  const categories=useSyncExternalStore(categoryStore?.subscribe || noHeroSubscription,categoryStore?.getSnapshot || getDefaultCategories,getDefaultCategories);
  const sections=useSyncExternalStore(sectionsStore?.subscribe || noHeroSubscription,sectionsStore?.getSnapshot || getDefaultSections,getDefaultSections),root=useRef(null);
  const sectionStyle=useSectionPresentation(root,sections.categories);
  const device=usePreviewDevice(root),gridStyle=resolvedFieldStyles(sections.categories.gridStyle,sections.categories.deviceGridStyles,device);
  return <section ref={root} className="jt-section" data-section-id="categories" style={sectionStyle}><SectionHeading eyebrow="EXPLORE JT WITH" title={sections.categories.title} desc={sections.categories.description}/><div className="jt-explore-grid" style={gridStyle}>{categories.map(item=><CategoryCard key={item.id} item={item}/>)}</div></section>;
}
const getDefaultPrograms=()=>defaultHomePrograms;
const safeProgramHref = value => { if (!value) return undefined; if (/^\/(?!\/)/.test(value) || /^#[a-z0-9_-]+$/i.test(value)) return value; try { const url=new URL(value); return ['http:','https:'].includes(url.protocol) && !url.username && !url.password ? value : undefined; } catch { return undefined; } };
function ProgramCard({item}) {
  const editing=React.useContext(EditorMode);
  const root=useRef(null), previous=useRef({});
  const device=usePreviewDevice(root);
  const styles=useMemo(()=>resolveStyleGroups(item.fieldStyles,item.deviceFieldStyles,device),[item.fieldStyles,item.deviceFieldStyles,device]);
  const cardStyle=resolvedFieldStyles(item.cardStyle,item.deviceCardStyles,device);
  useLayoutEffect(()=>{
    for(const field of ['name','description','statusText','image','link']) {
      const element=root.current?.querySelector(`[data-program-style="${field}"]`);
      if(!element) continue;
      for(const property of Object.keys(previous.current[field] || {})) element.style.removeProperty(property);
      for(const [property,value] of Object.entries(styles[field] || {})) element.style.setProperty(property,value,'important');
    }
    previous.current=styles;
  },[styles,item.iconUrl]);
  const text=value=><span data-shared-text dangerouslySetInnerHTML={html(value)}/>;
  const name=Array.isArray(item.name)?item.name.map(run=>run.text || ' ').join(''):item.name;
  return <article ref={root} className="jt-featured-card" data-program-id={item.id} style={{...cardStyle,display:item.visible===false?'none':undefined}}><div className="jt-featured-icon">{item.iconUrl ? <img data-program-style="image" src={item.iconUrl} alt="" loading="lazy" /> : <span>아이콘 준비 중</span>}</div><div className="jt-featured-content"><h3 data-program-field="name" data-program-style="name">{text(item.name)}</h3><p data-program-field="description" data-program-style="description">{text(item.description)}</p><div className="jt-featured-status" data-program-field="statusText" data-program-style="statusText">{text(item.statusText ?? statusLabels[item.status] ?? '상태 확인 중')}</div><a data-program-style="link" href={item.href === '' ? undefined : safeProgramHref(item.href ?? `/apps/${encodeURIComponent(item.id)}`)} className="jt-featured-link" aria-label={`${name} 자세히 보기`}>{item.linkLabel ?? '자세히 보기'} <ArrowRight size={18}/></a>{editing && <button type="button" className="jt-card-edit-icon" data-card-pencil="program-link" title="버튼 편집" aria-label="버튼 편집">✎</button>}</div></article>;
}
function FeaturedPrograms({programStore,sectionsStore}) {
  const programs=useSyncExternalStore(programStore?.subscribe || noHeroSubscription,programStore?.getSnapshot || getDefaultPrograms,getDefaultPrograms);
  const sections=useSyncExternalStore(sectionsStore?.subscribe || noHeroSubscription,sectionsStore?.getSnapshot || getDefaultSections,getDefaultSections),root=useRef(null);
  const sectionStyle=useSectionPresentation(root,sections.programs);
  const device=usePreviewDevice(root),gridStyle=resolvedFieldStyles(sections.programs.gridStyle,sections.programs.deviceGridStyles,device);
  return <section ref={root} className="jt-section jt-featured-programs" data-section-id="programs" style={sectionStyle} aria-labelledby="jt-program-heading"><div className="jt-featured-heading"><h2 id="jt-program-heading" data-section-field="title" data-section-style="title"><span data-shared-text dangerouslySetInnerHTML={html(sections.programs.title)}/></h2><p data-section-field="description" data-section-style="description"><span data-shared-text dangerouslySetInnerHTML={html(sections.programs.description)}/></p></div><div className="jt-featured-grid" style={gridStyle}>{orderHomePrograms(programs).filter(item=>item.homeVisible!==false).map(item=><ProgramCard key={item.id} item={item}/>)}</div></section>;
}
const getDefaultBrand=()=>defaultHomeBrand;
function BrandSection({brandStore}){
  const brand=useSyncExternalStore(brandStore?.subscribe || noHeroSubscription,brandStore?.getSnapshot || getDefaultBrand,getDefaultBrand);
  const root=useRef(null),previous=useRef({});
  const device=usePreviewDevice(root);
  const styles=useMemo(()=>resolveStyleGroups(brand.styles,brand.deviceStyles,device),[brand.styles,brand.deviceStyles,device]);
  const sectionStyle=resolvedFieldStyles(brand.sectionStyle,brand.deviceSectionStyles,device);
  useLayoutEffect(()=>{
    for(const field of ['title','description','button']){
      const element=root.current?.querySelector(`[data-brand-style="${field}"]`);
      if(!element) continue;
      for(const property of Object.keys(previous.current[field] || {})) element.style.removeProperty(property);
      for(const [property,value] of Object.entries(styles[field] || {})) element.style.setProperty(property,value,'important');
    }
    previous.current=styles;
  },[styles]);
  const text=value=><span data-shared-text dangerouslySetInnerHTML={html(value)}/>;
  return <section ref={root} className="jt-bottom" data-brand-id="brand" style={{...sectionStyle,display:brand.visible===false?'none':undefined}}><div><span className="jt-eyebrow">A NOTE FROM JT</span><h2 data-brand-field="title" data-brand-style="title">{text(brand.title)}</h2><p data-brand-field="description" data-brand-style="description">{text(brand.description)}</p></div><a href={brand.button.href || undefined} data-brand-style="button" className="jt-secondary">{brand.button.label} <ArrowUpRight size={16}/></a></section>;
}
function Home({heroStore,categoryStore,programStore,brandStore,sectionsStore}){return <><HomeHero heroStore={heroStore}/><div className="jt-ticker"><span>LEARN SOMETHING NEW</span><b>✳</b><span>MAKE YOUR OWN WAY</span><b>✳</b><span>CREATE WITH JOY</span><b>✳</b><span>GROW TOGETHER</span></div><Categories categoryStore={categoryStore} sectionsStore={sectionsStore}/><FeaturedPrograms programStore={programStore} sectionsStore={sectionsStore}/><BrandSection brandStore={brandStore}/></>}
const programArtwork = {'jini-luckybox':{Icon:Gift,tone:'lilac'},autoflow:{Icon:Layers3,tone:'blue'},'scene-gyeol':{Icon:Clapperboard,tone:'peach'},'jini-tts':{Icon:AudioLines,tone:'mint'}};
const textValue = value => Array.isArray(value) ? value.map(run=>run.break?'\n':run.text || '').join('') : String(value || '');
const programPath = item => `/apps/${encodeURIComponent(item.id)}`;
function usePrograms(store){return useSyncExternalStore(store?.subscribe || noHeroSubscription,store?.getSnapshot || getDefaultPrograms,getDefaultPrograms);}
function Apps({programStore,sectionsStore}){
  const entries=usePrograms(programStore), [filter,setFilter]=useState('전체'),root=useRef(null),device=usePreviewDevice(root);
  const sections=useSyncExternalStore(sectionsStore?.subscribe || noHeroSubscription,sectionsStore?.getSnapshot || getDefaultSections,getDefaultSections);
  const gridStyle=resolvedFieldStyles(sections.programs.catalogGridStyle,sections.programs.deviceCatalogGridStyles,device);
  const catalogStyles=useMemo(()=>resolveStyleGroups(sections.programs.styles,sections.programs.deviceStyles,device),[sections.programs.styles,sections.programs.deviceStyles,device]),previous=useRef({});
  useLayoutEffect(()=>{for(const field of ['catalogTitle','catalogDescription']){const node=root.current?.querySelector(`[data-section-style="${field}"]`);if(!node)continue;for(const key of Object.keys(previous.current[field]||{}))node.style.removeProperty(key);for(const [key,value] of Object.entries(catalogStyles[field]||{}))node.style.setProperty(key,value,'important');}previous.current=catalogStyles;},[catalogStyles]);
  const raw=entries.filter(item=>item.visible!==false).map(item=>({...item,category:item.category ?? defaultHomePrograms.find(original=>original.id===item.id)?.category}));
  const configured=sections.programs.catalogCategories;
  const definitions=configured ?? [...new Set(raw.map(item=>item.category).filter(Boolean))].map(name=>({id:name,name,aliases:[]}));
  const visible=raw.map(item=>{const category=definitions.find(entry=>entry.id===item.category || entry.name===item.category || (entry.aliases || []).includes(item.category));return {...item,category:category?.name || ''};});
  const categories=definitions.map(entry=>entry.name).filter(Boolean);
  return <section ref={root} className="jt-page jt-catalog" data-section-id="programs"><h1 data-section-field="catalogTitle" data-section-style="catalogTitle"><span data-shared-text dangerouslySetInnerHTML={html(sections.programs.catalogTitle ?? [{text:"앱 & "},{text:"프로그램",emphasis:true}])}/></h1><p className="jt-page-intro" data-section-field="catalogDescription" data-section-style="catalogDescription"><span data-shared-text dangerouslySetInnerHTML={html(sections.programs.catalogDescription ?? [{text:"아이디어가 일상에 도움이 되는 도구가 되기까지."},{break:true},{text:"JT가 만들고 있는 프로그램을 소개합니다."}])}/></p><div className="jt-catalog-filters" role="group" aria-label="프로그램 분야">{['전체',...categories].map(category=><button key={category} type="button" aria-pressed={filter===category} onClick={()=>setFilter(category)}>{category}</button>)}</div><div className="jt-catalog-grid" style={gridStyle}>{visible.filter(item=>filter==='전체'||item.category===filter).map(item=><CatalogCard key={item.id} item={item}/>)}</div></section>;
}
function CatalogCard({item,basePath="/apps",digital=false,gallery=false}){
 const editing=React.useContext(EditorMode);
 const root=useRef(null),device=usePreviewDevice(root),styles=useMemo(()=>resolveStyleGroups(item.fieldStyles,item.deviceFieldStyles,device),[item.fieldStyles,item.deviceFieldStyles,device]);
 const previous=useRef({}); useLayoutEffect(()=>{for(const field of ['name','description','image','link']){const node=root.current?.querySelector(`[data-program-style="${field}"]`);if(!node)continue;for(const key of Object.keys(previous.current[field]||{}))node.style.removeProperty(key);for(const [key,value] of Object.entries(styles[field]||{}))node.style.setProperty(key,value,'important');}previous.current=styles;},[styles,item.iconUrl]);
 const art=programArtwork[item.id]||{Icon:LayoutGrid,tone:'lilac'};
 return <article ref={root} className="jt-featured-card jt-catalog-card" id={item.id} data-program-id={item.id} style={resolvedFieldStyles(item.cardStyle,item.deviceCardStyles,device)}><div className="jt-featured-icon jt-catalog-image">{item.iconUrl?<img data-program-style="image" src={item.iconUrl} alt="" loading="lazy"/>:<IconArt Icon={art.Icon} tone={art.tone} large/>}</div><div className="jt-featured-content"><span className="jt-catalog-category">{item.category || '분야 미지정'}</span><h2 data-program-field="name" data-program-style="name"><span data-shared-text dangerouslySetInnerHTML={html(item.name)}/></h2><p data-program-field="description" data-program-style="description"><span data-shared-text dangerouslySetInnerHTML={html(item.description)}/></p>{!gallery && <div className="jt-featured-status" data-program-field="statusText">{digital ? (item.priceType==='free' ? '무료' : item.priceType==='paid' ? (Number.isFinite(Number(item.price)) && item.price !== null && item.price !== '' ? `유료 · ${Number(item.price).toLocaleString('ko-KR')}원` : '유료 · 가격 준비 중') : '가격 준비 중') : textValue(item.statusText) || statusLabels[item.status] || '상태 확인 중'}</div>}<a className="jt-featured-link" data-program-style="link" href={item.catalogHref === '' ? undefined : safeProgramHref(item.catalogHref ?? (basePath+'/'+encodeURIComponent(item.id)))}>{item.linkLabel || '자세히 보기'} <ArrowRight size={18}/></a>{editing && <button type="button" className="jt-card-edit-icon" data-card-pencil="program-link" title="버튼 편집" aria-label="버튼 편집">✎</button>}</div></article>;
}
const safeLink = value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}};
function GalleryInsert({onInsert,sectionId,beforeId}) {
 return <details className="jt-gallery-insert" data-gallery-insert><summary aria-label="콘텐츠 삽입">＋</summary><div>{[['heading','소제목'],['text','본문'],['image','이미지'],['video','영상'],['audio','음악'],['button','링크'],['divider','구분선'],['design','자유 디자인 영역']].map(([type,label])=><button type="button" key={type} onClick={event=>{onInsert(sectionId,beforeId,type);event.currentTarget.closest('details').open=false;}}>{label}</button>)}<button type="button" data-gallery-batch-insert data-gallery-section-id={sectionId || ''} data-gallery-before-id={beforeId || ''}>이미지 묶음</button></div></details>;
}
function DetailElement({element,sectionId,onZoom,gallery=false,onDesignChange,device}) {
 const editing=React.useContext(EditorMode);
 const designEditor=React.useContext(DesignEditorContext);
 if(gallery && element.type==='design' && element.design)return <React.Suspense fallback={<p>디자인 영역 불러오는 중…</p>}>{editing && designEditor ? <FreeDesignEditor area={element.design} onChange={onDesignChange} device={device} scope={designEditor.scope} panelTarget={designEditor.panelTarget} registerFile={designEditor.registerFile} onSelectEditor={()=>designEditor.onSelect(element.id)} onHistoryGroup={designEditor.onHistoryGroup} trackPendingFile={designEditor.trackPendingFile} frameDocument={designEditor.frameDocument} active={designEditor.activeId===element.id} onReplaceFont={designEditor.onReplaceFont}/> : <FreeDesignView area={element.design} device={device}/>}</React.Suspense>;
 const url=safeProgramHref(element.url);
 const field='detail:'+sectionId+':'+element.id+':text';
 if(element.type==='image') { if(!element.url)return editing ? <div className="jt-detail-empty-image" data-detail-element-id={element.id}>이미지를 두 번 클릭하여 선택</div> : null; const image=<img className="jt-detail-extra-image" data-detail-element-id={element.id} data-program-style={'detail:'+sectionId+':'+element.id+':image'} src={element.url} alt={element.alt || ''} onClick={!editing && onZoom ? onZoom:undefined}/>; return onZoom ? <div className="jt-gallery-image-container">{image}<button className="jt-gallery-zoom" type="button" data-gallery-view-image aria-label="작품 이미지 확대" onClick={onZoom}>⌕</button></div> : image; }
 if(element.type==='heading') return <h3 data-program-field={field} data-program-style={field}><span data-shared-text dangerouslySetInnerHTML={html(element.text || '소제목을 입력하세요')}/></h3>;
 if(gallery && element.type==='video') return <div data-detail-element-id={element.id} data-gallery-media-resize data-program-style={'detail:'+sectionId+':'+element.id+':media'}><GalleryVideo url={element.url} editing={editing}/></div>;
 if(gallery && element.type==='audio') return <div data-detail-element-id={element.id}>{element.url && <audio controls preload="none" src={element.url}/>} {editing && <button type="button" data-gallery-audio-edit>음악 주소·파일 {element.url?'변경':'추가'}</button>}</div>;
 if(element.type==='video') return safeLink(element.url) ? <p><a className="jt-secondary" data-detail-element-id={element.id} data-program-style={"detail:"+sectionId+":"+element.id+":link"} href={safeLink(element.url)} target="_blank" rel="noreferrer">{element.text || '영상 보기'}</a></p> : null;
 if(element.type==='button') return url || editing ? <p><a className="jt-primary" data-detail-element-id={element.id} data-program-style={"detail:"+sectionId+":"+element.id+":link"} href={url || undefined}>{element.text || '링크 설정'}</a></p> : null;
 if(element.type==='divider') return <hr/>;
 return <p style={{whiteSpace:'pre-wrap'}} data-program-field={field} data-program-style={field}><span data-shared-text dangerouslySetInnerHTML={html(element.text || element.placeholder || '')}/></p>;
}
function GalleryElements({section,editing,onInsert,onZoom,onDesignChange,device}) {
 const entries=(section.elements || []).filter(element=>element.visible!==false),groups=[];
 for(const element of entries){const previous=groups.at(-1);if(element.type==='image' && element.groupId && previous?.id===element.groupId)previous.items.push(element);else groups.push({id:element.type==='image' && element.groupId || element.id,items:[element]});}
 const render=element=><React.Fragment key={element.id}>{editing && <GalleryInsert onInsert={onInsert} sectionId={section.id} beforeId={element.id}/>}<div data-gallery-block={element.id} data-gallery-section={section.id} data-program-style={"detail:"+section.id+":"+element.id+":block"} className="jt-gallery-block">{editing && <><button type="button" data-gallery-drag-handle title="항목 순서 이동" aria-label="항목 순서 이동">⠿</button><button type="button" data-gallery-block-select title="항목 관리" aria-label="항목 관리">⋮</button></>}<DetailElement sectionId={section.id} element={element} gallery device={device} onDesignChange={design=>onDesignChange(section.id,element.id,design)} onZoom={()=>onZoom(section.id+':'+element.id)}/></div></React.Fragment>;
 return <>{groups.map(group=>group.items.length>1?<div key={group.id} className="jt-gallery-image-group">{group.items.map(element=><div key={element.id}>{render(element)}</div>)}</div>:render(group.items[0]))}{editing && <GalleryInsert onInsert={onInsert} sectionId={section.id}/>}</>;
}
function DigitalVideoPreview({url}) {
 const [open,setOpen]=useState(false);
 const safe=safeLink(url); if(!safe)return null;
 const parsed=new URL(safe), youtube=['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(parsed.hostname);
 const candidate=parsed.hostname==='youtu.be'?parsed.pathname.slice(1):parsed.pathname==='/watch'?parsed.searchParams.get('v'):parsed.pathname.startsWith('/embed/')?parsed.pathname.slice(7):null;
 const id=youtube && /^[A-Za-z0-9_-]{11}$/.test(candidate || '') ? candidate : null;
 const direct=/\.(mp4|webm)(?:$|[?#])/i.test(safe);
 return <div className="jt-digital-video"><button type="button" className="jt-secondary" onClick={()=>setOpen(!open)} aria-expanded={open}>영상 미리보기</button>{open && (id ? <iframe title="콘텐츠 영상 미리보기" src={`https://www.youtube-nocookie.com/embed/${id}`} loading="lazy" allowFullScreen/> : direct ? <video controls preload="metadata" src={safe}>동영상을 재생할 수 없습니다.</video> : <a href={safe} target="_blank" rel="noreferrer">영상 열기</a>)}</div>;
}
function ProgramDetail({id,programStore,sectionsStore,digital=false,gallery=false,about=false}){
 const editing=React.useContext(EditorMode);
 const [zoom,setZoom]=useState(null);
 const entries=useSyncExternalStore(programStore?.subscribe || noHeroSubscription,programStore?.getSnapshot || ((digital || gallery) ? getDefaultDigitalItems : getDefaultPrograms),(digital || gallery) ? getDefaultDigitalItems : getDefaultPrograms);
 const item=entries.find(entry=>entry.id===id && (programStore || entry.visible!==false));
 const sectionData=useSyncExternalStore(sectionsStore?.subscribe || noHeroSubscription,sectionsStore?.getSnapshot || getDefaultSections,getDefaultSections);
 const root=useRef(null),device=usePreviewDevice(root),previous=useRef({});
 const styles=useMemo(()=>resolveStyleGroups(item?.fieldStyles,item?.deviceFieldStyles,device),[item?.fieldStyles,item?.deviceFieldStyles,device]);
 const detail=item?.detail || {};
 const zoomImages=gallery ? [...(item?.iconUrl && detail.showHero!==false ? [{id:'hero',src:item.iconUrl}] : []),...(detail.sections || []).filter(section=>section.visible!==false).flatMap(section=>(section.elements || []).filter(element=>element.visible!==false && element.type==='image' && element.url).map(element=>({id:section.id+':'+element.id,src:element.url})))] : [];
 const zoomIndex=zoomImages.findIndex(image=>image.id===zoom);
 useEffect(()=>{if(zoomIndex<0)return; const doc=root.current?.ownerDocument; if(!doc)return; const onKey=e=>{if(e.key==='Escape')setZoom(null);else if(e.key==='ArrowRight')setZoom(zoomImages[(zoomIndex+1)%zoomImages.length].id);else if(e.key==='ArrowLeft')setZoom(zoomImages[(zoomIndex-1+zoomImages.length)%zoomImages.length].id);};doc.addEventListener('keydown',onKey);return ()=>doc.removeEventListener('keydown',onKey);},[zoomIndex,zoomImages.map(image=>image.id).join('|')]);

 useLayoutEffect(()=>{for(const node of root.current?.querySelectorAll('[data-program-style]') || []) {const field=node.dataset.programStyle; for(const key of Object.keys(previous.current[field] || {}))node.style.removeProperty(key); for(const [key,value] of Object.entries(styles[field] || {}))node.style.setProperty(key,value,'important');}previous.current=styles;},[styles,item?.detail]);
 if(!item)return <section className="jt-page"><h1>{gallery?'작품':digital?'콘텐츠':'프로그램'}을 찾을 수 없습니다.</h1><a href={gallery?'/gallery':digital?'/digital':'/apps'} className="jt-secondary">목록으로 돌아가기</a></section>;
 const name=textValue(item.name),art=programArtwork[item.id]||{Icon:LayoutGrid,tone:'lilac'};
 const insertGalleryBlock=(sectionId,beforeId,type)=>{
  if(!editing || !programStore || !gallery)return;
  const current=programStore.getSnapshot().find(entry=>entry.id===id);if(!current)return;
  const all=[...(current.detail?.sections || [])];let section=all.find(entry=>entry.id===sectionId);
  if(!section){section={id:crypto.randomUUID(),title:'',visible:true,hideWhenEmpty:false,elements:[]};all.push(section);}
  const elements=[...(section.elements || [])],at=beforeId?elements.findIndex(entry=>entry.id===beforeId):-1;
  elements.splice(at<0?elements.length:at,0,{id:crypto.randomUUID(),type,text:type==='heading'?'소제목을 입력하세요':type==='text'?'본문을 입력하세요':'',url:'',visible:true,...(type==='design'?{design:{version:1,width:1000,height:560,background:'#ffffff',backgroundOpacity:0,objects:[],deviceOverrides:{}}}:{})});
  programStore.update(id,{detail:{...current.detail,sections:all.map(entry=>entry.id===section.id?{...entry,elements}:entry)}});
 };

 return <section ref={root} className="jt-page jt-program-detail" data-program-id={item.id}>{!about && <a href={gallery?"/gallery":digital?"/digital":"/apps"} className="jt-detail-back">← {gallery?"크리에이티브 갤러리":digital?"디지털 콘텐츠":"앱 & 프로그램"}</a>}{!about && <div className="jt-detail-lead"><div><span className="jt-catalog-category">{(digital || gallery) ? (((gallery?sectionData.gallery:sectionData.digital)?.catalogCategories || (gallery?defaultGalleryCategories:defaultDigitalCategories)).find(category=>category.id===item.category)?.name || '분야 미지정') : (item.category ?? defaultHomePrograms.find(original=>original.id===item.id)?.category ?? '분야 미지정')}</span><h1 data-program-field="name" data-program-style="name"><span data-shared-text dangerouslySetInnerHTML={html(item.name)}/></h1>{gallery && detail.showDate && detail.date && <p><time dateTime={detail.date}>{detail.date}</time></p>}<p className="jt-page-intro" data-program-field="description" data-program-style="description"><span data-shared-text dangerouslySetInnerHTML={html(item.description)}/></p>{gallery ? null : digital ? <span className="jt-featured-status">{item.priceType==='free'?'무료':item.priceType==='paid'?(item.price != null && item.price !== '' ? `유료 · ${Number(item.price).toLocaleString('ko-KR')}원`:'유료 · 가격 준비 중'):'가격 준비 중'}</span> : <span className="jt-featured-status" data-program-field="statusText" data-program-style="statusText"><span data-shared-text dangerouslySetInnerHTML={html(item.statusText ?? statusLabels[item.status] ?? '상태 확인 중')}/></span>}</div>{(!gallery || detail.showHero!==false) && <div className="jt-detail-image jt-gallery-image-container">{item.iconUrl?<><img data-program-style="image" src={item.iconUrl} alt="" onClick={gallery && !editing ? ()=>setZoom('hero'):undefined}/>{gallery && <button className="jt-gallery-zoom" type="button" data-gallery-view-image aria-label="대표 이미지 확대" onClick={()=>setZoom('hero')}>⌕</button>}</>:<IconArt Icon={art.Icon} tone={art.tone} large/>}</div>}</div>}{about && <><span className="jt-eyebrow">ABOUT JT WITH</span><h1 data-program-field="name" data-program-style="name"><span data-shared-text dangerouslySetInnerHTML={html(item.name)}/></h1></>}{digital && detail.fileFormats && <p>제공 파일 형식: <span data-program-field="meta:fileFormats" data-program-style="meta:fileFormats"><span data-shared-text dangerouslySetInnerHTML={html(detail.fileFormats)}/></span></p>}{digital && detail.pricing && <p>가격 및 이용 안내: <span data-program-field="meta:pricing" data-program-style="meta:pricing"><span data-shared-text dangerouslySetInnerHTML={html(detail.pricing)}/></span></p>}{digital && <DigitalVideoPreview url={detail.videoUrl}/>} {gallery && detail.videoUrl && <GalleryVideo url={detail.videoUrl} editing={editing}/>} {gallery && safeLink(detail.audioUrl) && <div><p>음악 감상</p><audio controls preload="none" src={safeLink(detail.audioUrl)}>이 브라우저에서 음성 재생을 지원하지 않습니다.</audio><a href={safeLink(detail.audioUrl)} target="_blank" rel="noreferrer">음악 링크 열기</a></div>} {gallery && safeLink(detail.externalUrl) && <p><a className="jt-secondary" href={safeLink(detail.externalUrl)} data-program-detail-link="externalUrl" target="_blank" rel="noreferrer">{detail.externalUrlLabel || '작품 링크 보기'}</a></p>} {!digital && !gallery && safeLink(detail.videoUrl)&&<p><a href={safeLink(detail.videoUrl)} data-program-detail-link="videoUrl" target="_blank" rel="noreferrer" className="jt-secondary">{detail.videoUrlLabel || "소개 영상 보기"}</a></p>}<div className="jt-detail-sections">{((digital || gallery) ? (detail.sections || []) : getDetailSections(item)).filter(section=>section.visible!==false && !(!editing && section.hideWhenEmpty && !(section.elements || []).some(element=>element.visible!==false && (textValue(element.text).trim() || element.url)))).map(section=><section key={section.id} data-detail-section-id={section.id} data-program-style={"detail:"+section.id+":section"}>{(!gallery || section.title) && <h2 data-program-field={"detail:"+section.id+":title"} data-program-style={"detail:"+section.id+":title"}><span data-shared-text dangerouslySetInnerHTML={html(section.title || '제목 없음')}/></h2>}{gallery ? <GalleryElements section={section} editing={editing} onInsert={insertGalleryBlock} onZoom={setZoom} device={device} onDesignChange={(sectionId,elementId,design)=>{const current=programStore?.getSnapshot().find(entry=>entry.id===id);if(!current)return;const sections=current.detail.sections.map(section=>section.id===sectionId?{...section,elements:section.elements.map(element=>element.id===elementId?{...element,design}:element)}:section);programStore.update(id,{detail:{...current.detail,sections}});}}/> : (section.elements || []).filter(element=>element.visible!==false).map(element=><DetailElement key={element.id} sectionId={section.id} element={element}/>)}</section>)}{gallery && editing && !(detail.sections || []).length && <GalleryInsert onInsert={insertGalleryBlock}/>}</div><div className="jt-detail-actions">{(gallery ? [] : digital ? [['구매 안내',detail.purchaseUrl],['다운로드',detail.downloadUrl]] : [['무료 체험',detail.trialUrl],['구매 안내',detail.purchaseUrl],['다운로드',detail.downloadUrl]]).map(([label,url])=>safeLink(url)&&<a key={label} href={safeLink(url)} data-program-detail-link={label==='무료 체험'?'trialUrl':label==='구매 안내'?'purchaseUrl':'downloadUrl'} className="jt-primary" target="_blank" rel="noreferrer">{detail[(label==='무료 체험'?'trialUrl':label==='구매 안내'?'purchaseUrl':'downloadUrl')+'Label'] || label}</a>)}</div>{gallery && zoomIndex>=0 && <div className="jt-gallery-lightbox" role="dialog" aria-modal="true" aria-label="작품 이미지 확대" onClick={e=>{if(e.target===e.currentTarget)setZoom(null);}}><button type="button" onClick={()=>setZoom(null)}>닫기</button><img src={zoomImages[zoomIndex].src} alt="확대된 작품"/>{zoomImages.length>1 && <div className="jt-gallery-lightbox-nav"><button type="button" onClick={()=>setZoom(zoomImages[(zoomIndex-1+zoomImages.length)%zoomImages.length].id)}>← 이전 이미지</button><span>{zoomIndex+1} / {zoomImages.length}</span><button type="button" onClick={()=>setZoom(zoomImages[(zoomIndex+1)%zoomImages.length].id)}>다음 이미지 →</button></div>}</div>}</section>;
}
const getDefaultDigitalItems=()=>defaultDigitalItems;
function DigitalCatalog({digitalStore,sectionsStore,onDigitalAdd,onDigitalCategoryAdd,gallery=false}) {
 const editing=React.useContext(EditorMode);
 const items=useSyncExternalStore(digitalStore?.subscribe || noHeroSubscription,digitalStore?.getSnapshot || getDefaultDigitalItems,getDefaultDigitalItems);
 const sections=useSyncExternalStore(sectionsStore?.subscribe || noHeroSubscription,sectionsStore?.getSnapshot || getDefaultSections,getDefaultSections);
 const config=(gallery ? sections.gallery : sections.digital) || {}, definitions=config.catalogCategories || (gallery ? defaultGalleryCategories : defaultDigitalCategories);
 const [filter,setFilter]=useState('전체'),[search,setSearch]=useState(''),root=useRef(null),device=usePreviewDevice(root);
 const gridStyle=resolvedFieldStyles(config.catalogGridStyle,config.deviceCatalogGridStyles,device);
 const styles=useMemo(()=>resolveStyleGroups(config.styles,config.deviceStyles,device),[config.styles,config.deviceStyles,device]),previous=useRef({});
 useLayoutEffect(()=>{for(const field of ['catalogTitle','catalogDescription']){const node=root.current?.querySelector(`[data-section-style="${field}"]`);if(!node)continue;for(const key of Object.keys(previous.current[field]||{}))node.style.removeProperty(key);for(const [key,value] of Object.entries(styles[field]||{}))node.style.setProperty(key,value,'important');}previous.current=styles;},[styles]);
 const visible=items.filter(item=>item.visible!==false).filter(item=>filter==='전체'||item.category===filter).filter(item=>`${textValue(item.name)} ${textValue(item.description)}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
 return <section ref={root} className="jt-page jt-catalog" data-section-id={gallery?"gallery":"digital"}><h1 data-section-field="catalogTitle" data-section-style="catalogTitle"><span data-shared-text dangerouslySetInnerHTML={html(config.catalogTitle || (gallery?'크리에이티브 갤러리':'디지털 콘텐츠'))}/></h1><p className="jt-page-intro" data-section-field="catalogDescription" data-section-style="catalogDescription"><span data-shared-text dangerouslySetInnerHTML={html(config.catalogDescription || (gallery?'JT의 시선으로 담아낸 다양한 창작과 시도를 소개합니다.':'일상과 배움에 필요한 디지털 콘텐츠를 만나보세요.'))}/></p><div className="jt-catalog-filters" role="group" aria-label={gallery?"작품 분야":"콘텐츠 분야"}>{[{id:'전체',name:'전체'},...definitions.filter(category=>category.visible!==false)].map(category=><button type="button" key={category.id} data-gallery-filter={gallery?category.id:undefined} data-digital-category-id={category.id==='전체'?undefined:category.id} data-editor-category-id={category.id==='전체'?undefined:category.id} data-editor-category-scope={category.id==='전체'?undefined:(gallery?'gallery':'digital')} draggable={editing && category.id!=='전체'} style={resolvedFieldStyles(category.buttonStyle,category.deviceButtonStyles,device)} aria-pressed={filter===category.id} onClick={()=>setFilter(category.id)}><span data-digital-category-name>{category.name}</span>{gallery && editing && category.id!=='전체' && <span role="button" tabIndex="0" data-gallery-category-edit title="카테고리 편집" aria-label={category.name+" 편집"}> ✎</span>}</button>)}{editing && <button type="button" data-editor-category-add aria-label="카테고리 추가" title="카테고리 추가" onClick={onDigitalCategoryAdd}>＋</button>}</div><label className="jt-digital-search">{gallery?"작품 검색":"콘텐츠 검색"} <input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder={gallery?"작품명 또는 설명":"콘텐츠명 또는 설명"}/></label><div className="jt-catalog-grid" style={gridStyle}>{visible.map(item=><CatalogCard key={item.id} item={{...item,category:definitions.find(c=>c.id===item.category)?.name || ''}} basePath={gallery?"/gallery":"/digital"} digital={!gallery} gallery={gallery}/>)}{editing && <button type="button" className="jt-featured-card jt-digital-add" data-digital-add onClick={()=>{onDigitalAdd?.(filter);setSearch('');}}>{gallery?'＋ 작품 추가':'＋ 콘텐츠 추가'}</button>}</div>{!visible.length && <p>{gallery?'표시할 작품이 없습니다.':'표시할 콘텐츠가 없습니다.'}</p>}</section>;
}
function EmptyPage({kind}){const gallery=kind==='gallery';return <section className="jt-page"><span className="jt-eyebrow">{gallery?'CREATIVE COLLECTION':'DIGITAL LIBRARY'}</span><h1>{gallery?<>크리에이티브 <em>갤러리</em></>:<>디지털 <em>콘텐츠</em></>}</h1><p className="jt-page-intro">{gallery?'JT의 시선으로 담아낸 다양한 창작과 시도를 소개합니다.':'아이디어를 일상에서 활용할 수 있도록 디지털 콘텐츠를 준비하고 있습니다.'}</p><div className="jt-empty"><IconArt Icon={gallery?Palette:FolderOpen} tone={gallery?'peach':'blue'} large/><span>COMING TOGETHER</span><h2>{gallery?'작품을 차곡차곡 준비하고 있어요.':'새로운 콘텐츠를 준비하고 있어요.'}</h2><p>새로운 이야기를 이곳에서 만나보세요.</p><a href="/" className="jt-secondary">홈으로 돌아가기 <ArrowRight size={16}/></a></div></section>}
function About(){return <section className="jt-page jt-about"><span className="jt-eyebrow">ABOUT JT WITH</span><h1>안녕하세요,<br/><em>JT WITH</em>입니다.</h1><p className="jt-about-lead">배우는 즐거움과 만드는 기쁨을<br/>일상의 더 가까운 곳으로.</p><div className="jt-about-grid"><div><span>OUR STORY</span><h2>호기심에서 시작해<br/>함께 나누는 이야기.</h2><p>JT WITH는 배움, 디지털 도구, 콘텐츠와 창작을 한곳에 모은 개인 브랜드 공간입니다. 일상 속 작은 불편을 발견하고, 새로운 아이디어를 시도하며 그 과정을 함께 나눕니다.</p><p>당신의 관심과 가능성이 이어지는 공간이 되기를 바랍니다.</p><a className="jt-primary" href="/class">지니튜터 클래스 만나보기 <ArrowRight size={16}/></a></div><div className="jt-about-art"><IconArt Icon={Sparkles} tone="lilac" large/><span>CURIOUS MIND,<br/>CREATIVE LIFE.</span></div></div></section>}
export default function JTWith({path,onAccount,onAdmin,heroStore,categoryStore,programStore,brandStore,sharedStore,sectionsStore,digitalStore,galleryStore,aboutStore,onDigitalAdd,onDigitalCategoryAdd,onGalleryAdd,onGalleryCategoryAdd,editorMode=false,designEditor=null}) { return <EditorMode.Provider value={editorMode}><DesignEditorContext.Provider value={designEditor}><div className="jt-site"><SiteHeader path={path} sharedStore={sharedStore}/>{path==='/class'?null:<main>{path==='/'?<Home heroStore={heroStore} categoryStore={categoryStore} programStore={programStore} brandStore={brandStore} sectionsStore={sectionsStore}/>:path==='/apps'?<Apps programStore={programStore} sectionsStore={sectionsStore}/>:path.startsWith('/apps/')?<ProgramDetail key={path} id={decodeURIComponent(path.slice(6))} programStore={programStore}/>:path==='/digital'?<DigitalCatalog digitalStore={digitalStore} sectionsStore={sectionsStore} onDigitalAdd={onDigitalAdd} onDigitalCategoryAdd={onDigitalCategoryAdd}/>:path.startsWith('/digital/')?<ProgramDetail key={path} id={decodeURIComponent(path.slice(9))} programStore={digitalStore} sectionsStore={sectionsStore} digital/>:path==='/gallery'?<DigitalCatalog digitalStore={galleryStore} sectionsStore={sectionsStore} onDigitalAdd={onGalleryAdd} onDigitalCategoryAdd={onGalleryCategoryAdd} gallery/>:path.startsWith('/gallery/')?<ProgramDetail key={path} id={decodeURIComponent(path.slice(9))} programStore={galleryStore} sectionsStore={sectionsStore} gallery/>:path==='/about'?(aboutStore?<ProgramDetail id="about-page" programStore={aboutStore} sectionsStore={sectionsStore} gallery about/>:<About/>):path==='/account'?<section className="jt-page"><span className="jt-eyebrow">YOUR SPACE</span><h1>로그인 / <em>마이페이지</em></h1><p className="jt-page-intro">기존 지니튜터클래스 계정과 수강함을 확인할 수 있습니다.</p><div className="jt-account"><button className="jt-primary" onClick={onAccount}>마이페이지 열기 <ArrowRight size={16}/></button><a className="jt-secondary" href="/class">클래스 로그인으로 이동</a><p>수강함은 현재 예시 화면입니다.</p></div></section>:path==='/admin'?<section className="jt-page"><span className="jt-eyebrow">ADMINISTRATION</span><h1>관리자 <em>페이지</em></h1><p className="jt-page-intro">관리자 계정으로 로그인하여 기존 대시보드를 이용하세요.</p><button className="jt-primary" onClick={onAdmin}>관리자 로그인 <ArrowRight size={16}/></button></section>:<section className="jt-page"><h1>페이지를 찾을 수 없습니다.</h1><a href="/" className="jt-secondary">홈으로 돌아가기</a></section>}</main>}<Footer sharedStore={sharedStore}/></div></DesignEditorContext.Provider></EditorMode.Provider> }
