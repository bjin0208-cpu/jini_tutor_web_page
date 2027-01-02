import { moveGalleryBlock } from '../data/freeDesign';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import JTWith from './JTWith';
import { createHomeHeroStore } from '../data/homeHero';
import { imageAlignmentOffset } from '../data/imageAlignment';
import { reorderEditorCategory } from '../data/editorCategoryOrder';
import { resolveEditorDestination } from '../data/editorNavigation';
import { getDetailSections } from '../data/programDetails';
import { createHomeCategoryStore } from '../data/homeCategories';
import { createHomeProgramStore, defaultHomePrograms, orderHomePrograms } from '../data/homePrograms';
import { createDigitalContentStore, defaultDigitalCategories } from '../data/digitalContent';
import { defaultGalleryCategories } from '../data/galleryContent';
import { createHomeBrandStore } from '../data/homeBrand';
import { createHomeSharedStore } from '../data/homeShared';
import { createHomeSectionsStore } from '../data/homeSections';
import { clearStyleField, patchScopedGroup, patchScopedFlat, hasStyleOverride } from '../data/responsiveStyles';
import { createEditorHistory } from '../data/editorHistory';
import { loadLocalDraft, saveLocalDraft, packDraft, unpackDraft, queueLocalDraftWrite, referencedFontIds } from '../data/localEditorDraft';
import { listFonts } from '../data/localFonts';
import './home-visual-preview.css';

const pages = [['/', '홈'], ['/class', '지니튜터 클래스'], ['/apps', '앱 & 프로그램'], ['/digital', '디지털 콘텐츠'], ['/gallery', '크리에이티브 갤러리'], ['/about', 'JT 소개'], ['/account', '로그인 / 마이페이지'], ['/admin', '관리자']];
const sizes = { desktop: 1440, tablet: 768, mobile: 375 };
const StableJTWith = React.memo(JTWith);
const noAction = () => {};
const frameHtml = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="home-visual-preview"><div id="preview-root"></div></body></html>';

// Store text and explicit emphasis/line breaks, never arbitrary editable HTML.
function readHeroText(element) {
  const runs = [];
  const walk = (node, emphasis = false) => {
    if (node.nodeType === Node.TEXT_NODE) { if (node.nodeValue) runs.push({text: node.nodeValue, ...(emphasis ? {emphasis:true} : {})}); return; }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.tagName === 'BR') { runs.push({break:true}); return; }
    const block = node !== element && ['DIV', 'P'].includes(node.tagName);
    if (block && runs.length && !runs[runs.length - 1].break) runs.push({break:true});
    node.childNodes.forEach(child => walk(child, emphasis || node.tagName === 'EM'));
  };
  walk(element);
  return runs;
}

function validUrl(value) {
  if (!value) return true;
  if (/^\/(?!\/)/.test(value) || /^#[a-z0-9_-]+$/i.test(value)) return true;
  try { const parsed = new URL(value); return ['http:', 'https:'].includes(parsed.protocol) && !!parsed.hostname && !parsed.username && !parsed.password; } catch { return false; }
}

// The header logo contains a mark and a subtitle; only its brand label is editable.
function linkLabelNode(link) {
  const container = link.matches('.jt-logo') ? link.children[1] : link;
  const nodes = container ? Array.from(container.childNodes).filter(node => node.nodeType === Node.TEXT_NODE) : [];
  return nodes.find(node => node.textContent.trim()) || nodes[0];
}
function linkLabelText(link) {
  if(link.matches('.jt-logo,.jt-footer-logo')) return linkLabelNode(link)?.textContent.trim() || '';
  return link.textContent.trim();
}

// Selection stores a stable data identity, not a node from a disposable iframe.
function elementSelector(element) {
  if (!element) return null;
  const root = element.closest('[data-digital-category-id],[data-category-id],[data-program-id],[data-section-id],[data-brand-id],[data-shared-link],[data-shared-section],[data-hero-style]') || element.closest('#preview-root');
  if (!root) return null;
  const attrs = ['digitalCategoryId','categoryId','programId','sectionId','brandId','sharedLink','sharedSection','heroStyle'];
  const key = attrs.find(name => root.dataset[name] !== undefined);
  const attr = key?.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  let selector = key ? `[data-${attr}=${JSON.stringify(root.dataset[key])}]` : '#preview-root';
  // Desktop and mobile navigation can render the same link identity twice.
  if (root.dataset.sharedLink && root.closest('.jt-header-actions')) selector = `.jt-header-actions ${selector}`;
  else if (root.dataset.sharedLink && root.closest('.jt-nav')) selector = `.jt-nav ${selector}`;
  const path = [];
  for (let node = element; node !== root; node = node.parentElement) {
    if (!node?.parentElement) return null;
    path.unshift(`${node.tagName.toLowerCase()}:nth-child(${Array.prototype.indexOf.call(node.parentElement.children,node)+1})`);
  }
  return [selector,...path].join(' > ');
}

export default function HomeVisualPreview({ active = true, activationKey = 0, onDirtyChange = noAction, onExit = noAction }) {
  const heroStore = useRef(null);
  if (!heroStore.current) heroStore.current = createHomeHeroStore();
  const categoryStore = useRef(null);
  if (!categoryStore.current) categoryStore.current = createHomeCategoryStore();
  const [editorPage, setEditorPage] = useState('/');
  const appProgramStore = useRef(null);
  if (!appProgramStore.current) appProgramStore.current = createHomeProgramStore();
  const digitalStore = useRef(null);
  if (!digitalStore.current) digitalStore.current = createDigitalContentStore();
  const galleryStore = useRef(null);
  if (!galleryStore.current) galleryStore.current = createDigitalContentStore('gallery');
  const aboutStore = useRef(null);
  if (!aboutStore.current) aboutStore.current = createDigitalContentStore('about');
  const isAboutPage = editorPage === '/about';
  const isDigitalPage = editorPage === '/digital' || editorPage.startsWith('/digital/');
  const isGalleryPage = isAboutPage || editorPage === '/gallery' || editorPage.startsWith('/gallery/');
  const isCreativePage = isDigitalPage || isGalleryPage;
  const categoryDefaults = isGalleryPage ? defaultGalleryCategories : defaultDigitalCategories;
  const programStore = isAboutPage ? aboutStore : isGalleryPage ? galleryStore : isDigitalPage ? digitalStore : appProgramStore;
  const brandStore = useRef(null);
  if (!brandStore.current) brandStore.current = createHomeBrandStore();
  const sharedStore = useRef(null);
  if (!sharedStore.current) sharedStore.current = createHomeSharedStore();
  const sectionsStore = useRef(null);
  if (!sectionsStore.current) sectionsStore.current = createHomeSectionsStore();
  const [managedId, setManagedId] = useState('');
  const managedImageId = useRef(null);
  const galleryBatchPicker = useRef(null);
  const galleryBatchTarget = useRef(null);
  const galleryMediaPicker = useRef(null);
  const galleryMediaTarget = useRef(null);
  const [viewport, setViewport] = useState('desktop');
  const [styleScope, setStyleScope] = useState('desktop');
  const [revision, setRevision] = useState(0);
  const [frameGeneration, setFrameGeneration] = useState(0);
  const testFrame = import.meta.env.DEV && new URLSearchParams(window.location.search).has('editorFrameTest');
  const [fullscreen, setFullscreen] = useState(true);
  useEffect(() => { if (active) setFullscreen(true); }, [active, activationKey]);
  const [previewSize, setPreviewSize] = useState({width: 0, height: 0});
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState('로컬 초안을 확인하는 중입니다.');
  const [panelOpen, setPanelOpen] = useState(() => window.matchMedia('(min-width: 1200px)').matches);
  const [panelTarget, setPanelTarget] = useState(null);
  const [activeDesignId,setActiveDesignId]=useState(null);
  const [mode, setMode] = useState('edit');
  const [selection, setSelection] = useState(null);
  const [activeStyleKeys, setActiveStyleKeys] = useState(null);
  const addDigitalCategory = useCallback(() => {
    const section=sectionsStore.current.getSnapshot().digital;
    const list=section?.catalogCategories || defaultDigitalCategories;
    sectionsStore.current.update('digital',{catalogCategories:[...list,{id:crypto.randomUUID(),name:'새 카테고리',visible:true}]});
  }, []);

  const addGalleryCategory = useCallback(() => {
    const section=sectionsStore.current.getSnapshot().gallery;
    const list=section?.catalogCategories || defaultGalleryCategories;
    sectionsStore.current.update('gallery',{catalogCategories:[...list,{id:crypto.randomUUID(),name:'새 카테고리',visible:true}]});
  }, []);
  const addGalleryArtwork = useCallback(category => {
    const id=galleryStore.current.add();
    if(category && category!=='전체')galleryStore.current.update(id,{category});
    setManagedId(id);setActiveStyleKeys(null);setSelection(null);
  }, []);
  // Keep the preview component stable while a contentEditable field is being typed.
  const addDigitalContent = useCallback(category => {
    const id=digitalStore.current.add();
    if(category && category!=='전체')digitalStore.current.update(id,{category});
    setManagedId(id);setActiveStyleKeys(null);setSelection(null);
  }, []);
  const setSelected = value => {if(value) setPanelOpen(true);setActiveStyleKeys(value?.kind==='image' ? (value.element.matches('.jt-hero-feature-image') ? ['--editor-image-scale','width','max-width','scale','clip-path'] : ['scale','clip-path']) : null);setSelection(value ? {kind:value.kind, linkOnly:value.linkOnly, selector:elementSelector(value.element)} : null);};
  const [linkValue, setLinkValue] = useState('');
  const [linkText, setLinkText] = useState('');
  const [imageSize, setImageSize] = useState(100);
  const [position, setPosition] = useState({ top: 0, left: 0, visible: false });
  const [navigationPosition, setNavigationPosition] = useState({top:0,left:0,visible:false});
  const [imageBox, setImageBox] = useState(null);
  const imageInteraction = useRef(null);
  const imageGesture = useRef(null);
  const suppressImageClick = useRef(false);
  const [fontSize, setFontSize] = useState('');
  const [color, setColor] = useState('#333333');
  const hero = useSyncExternalStore(heroStore.current.subscribe, heroStore.current.getSnapshot);
  const shared = useSyncExternalStore(sharedStore.current.subscribe, sharedStore.current.getSnapshot);
  const categories = useSyncExternalStore(categoryStore.current.subscribe, categoryStore.current.getSnapshot);
  const appPrograms = useSyncExternalStore(appProgramStore.current.subscribe, appProgramStore.current.getSnapshot);
  const programs = useSyncExternalStore(programStore.current.subscribe, programStore.current.getSnapshot);
  const digitalItems = useSyncExternalStore(digitalStore.current.subscribe, digitalStore.current.getSnapshot);
  const galleryItems = useSyncExternalStore(galleryStore.current.subscribe, galleryStore.current.getSnapshot);
  const brand = useSyncExternalStore(brandStore.current.subscribe, brandStore.current.getSnapshot);
  const sections = useSyncExternalStore(sectionsStore.current.subscribe, sectionsStore.current.getSnapshot);
  const galleryDetailId = editorPage.startsWith('/gallery/') ? decodeURIComponent(editorPage.slice('/gallery/'.length)) : null;
  const managedProgram = programs.find(item => item.id === galleryDetailId) || programs.find(item => item.id === managedId) || programs[0];
  const isHomePage = editorPage === '/';
  const isCatalogPage = editorPage === '/apps' || editorPage === '/digital' || editorPage === '/gallery';
  const isDetailPage = isAboutPage || editorPage.startsWith('/apps/') || editorPage.startsWith('/digital/') || editorPage.startsWith('/gallery/');
  const catalogKey = isGalleryPage ? 'gallery' : isDigitalPage ? 'digital' : 'programs';
  const catalogPath = isGalleryPage ? '/gallery' : isDigitalPage ? '/digital' : '/apps';
  const plainText = value => Array.isArray(value) ? value.map(run => run.break ? '\n' : run.text || '').join('') : value || '';
  const cards = [...categories.map(item => ({...item, kind:'category'})), ...programs.map(item => ({...item, kind:'program'}))];
  const [gapX, setGapX] = useState('');
  const [gapY, setGapY] = useState('');
  const [applyAllCards, setApplyAllCards] = useState(false);

  const [frameDocument, setFrameDocument] = useState(null);
  const urls = useRef([]);
  const imageFiles = useRef(new Map());
  const pendingFiles = useRef(new Set());
  const trackPendingFile = promise => { const task=Promise.resolve(promise); pendingFiles.current.add(task); scheduleDraft.current(); task.finally(()=>{pendingFiles.current.delete(task);scheduleDraft.current();}).catch(()=>{}); return task; };
  const scheduleDraft = useRef(() => {});
  const saveDraftNow = useRef(() => {});
  const composing = useRef(false);
  const originals = useRef(new Map());
  const picker = useRef(null);
  const preview = useRef(null);
  useLayoutEffect(() => {
    const element = preview.current;
    if (!element || !active) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setPreviewSize(previous => previous.width === width && previous.height === height ? previous : {width, height});
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, fullscreen, draftReady]);
  const frame = useRef(null);
  const floating = useRef(null);
  const backgroundPending = useRef(false);
  const dragged = useRef(null);
  const categoryGesture = useRef(null);
  const suppressCategoryClick = useRef(false);
  const pendingText = useRef(null);
  const resetting = useRef(false);
  const historyRef = useRef(null);
  const historyGroup = useRef(null);
  const [historyStatus, setHistoryStatus] = useState({canUndo:false,canRedo:false});

  useEffect(() => () => { urls.current.forEach(URL.revokeObjectURL); }, []);
  useEffect(() => {
    const history=createEditorHistory({hero:heroStore.current,categories:categoryStore.current,programs:appProgramStore.current,digital:digitalStore.current,gallery:galleryStore.current,about:aboutStore.current,brand:brandStore.current,shared:sharedStore.current,sections:sectionsStore.current},{onChange:setHistoryStatus,group:()=>historyGroup.current});
    historyRef.current=history;setHistoryStatus(history.status());
    return ()=>{historyRef.current?.dispose();historyRef.current=null;};
  }, []);
  const navigateHistory=direction=>{
    historyGroup.current=null;
    flushPendingText();
    if(historyRef.current?.[direction]()) {setSelected(null);setImageSize(100);}
  };
  useEffect(()=>{
    if(!active)return;
    const handle=event=>{
      if(!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing || event.keyCode===229)return;
      const target=event.target;
      if(target?.isContentEditable || target?.closest?.('[contenteditable="true"],textarea,input:not([type="range"]):not([type="checkbox"]):not([type="color"]),select'))return;
      const key=event.key.toLowerCase();
      const direction=key==='z'?(event.shiftKey?'redo':'undo'):key==='y'?'redo':null;
      if(!direction)return;
      event.preventDefault();navigateHistory(direction);
    };
    window.addEventListener('keydown',handle,true);
    frameDocument?.addEventListener('keydown',handle,true);
    return ()=>{window.removeEventListener('keydown',handle,true);frameDocument?.removeEventListener('keydown',handle,true);};
  },[active,frameDocument]);
  useEffect(() => {
    const stores=[heroStore.current,categoryStore.current,appProgramStore.current,digitalStore.current,galleryStore.current,aboutStore.current,brandStore.current,sharedStore.current,sectionsStore.current];
    const unsubscribe=stores.map(store=>store.subscribe(()=>{if(!resetting.current) onDirtyChange(true);}));
    return () => unsubscribe.forEach(stop=>stop());
  }, [onDirtyChange]);
  useEffect(() => {
    const stores={hero:heroStore.current,categories:categoryStore.current,programs:appProgramStore.current,digital:digitalStore.current,gallery:galleryStore.current,about:aboutStore.current,brand:brandStore.current,shared:sharedStore.current,sections:sectionsStore.current};
    let cancelled=false, ready=false, timer=null, revision=0, lastSavedAt=null;
    const schedule=()=>{if(!ready)return;revision++;clearTimeout(timer);if(!cancelled)setDraftStatus('저장되지 않은 변경 사항 있음');timer=setTimeout(write,800);};
    const write=()=>{
      if(!ready)return Promise.resolve(false);
      clearTimeout(timer);timer=null;
      if(composing.current){schedule();return Promise.resolve(false);}
      const input=frame.current?.contentDocument?.activeElement;
      if(input?.matches?.('textarea[data-design-control]'))input.blur();
      flushPendingText();
      if(!cancelled)setDraftStatus('임시 저장 중');
      return queueLocalDraftWrite(async()=>{
        try {
          while(pendingFiles.current.size){const results=await Promise.allSettled([...pendingFiles.current]);if(results.some(result=>result.status==='rejected'))throw new Error('첨부 파일 처리를 완료하지 못했습니다.');}
          flushPendingText();
          const current=revision;
          const snapshot=Object.fromEntries(Object.entries(stores).map(([key,store])=>[key,store.getSnapshot()]));
          const fontIds=referencedFontIds(snapshot);
          if(fontIds.length){const available=new Map((await listFonts()).map(font=>[font.id,font]));if(fontIds.some(id=>!(available.get(id)?.bytes instanceof ArrayBuffer) || !available.get(id).bytes.byteLength))throw new Error('사용 중인 글꼴 파일이 이 브라우저에 없어 저장하지 않았습니다.');}
          const record=packDraft(snapshot,imageFiles.current);
          record.savedAt=Math.max(record.savedAt,(lastSavedAt ?? 0)+1);
          await saveLocalDraft(record,lastSavedAt);
          lastSavedAt=record.savedAt;
          if(!cancelled && current===revision)setDraftStatus(`임시 저장 완료 (${new Date(record.savedAt).toLocaleString('ko-KR')})`);
          return true;
        } catch(error) {let message=error.message || '저장 공간과 브라우저 설정을 확인해 주세요.';if(error.name==='QuotaExceededError'){message='브라우저 저장 공간이 부족합니다. 기존 파일을 삭제하기 전에 백업해 주세요.';try{const estimate=await navigator.storage?.estimate?.();if(estimate?.quota)message+=` (사용 약 ${Math.ceil((estimate.usage || 0)/1048576)}MB / 전체 약 ${Math.floor(estimate.quota/1048576)}MB)`;}catch{}}if(!cancelled)setDraftStatus(`임시 저장 실패: ${message}`);return false;}
      });
    };
    scheduleDraft.current=schedule;saveDraftNow.current=write;
    const unsub=Object.values(stores).map(store=>store.subscribe(schedule));
    loadLocalDraft().then(record=>{
      if(cancelled)return;
      lastSavedAt=record?.savedAt ?? null;
      if(record){
        const data=unpackDraft(record,imageFiles.current,urls.current);
        if(data.digital == null) data.digital=[];
        if(data.gallery == null) data.gallery=[];
        if(data.about == null) data.about=aboutStore.current.getSnapshot();
        if(Object.keys(stores).some(key=>data[key] == null))throw new Error('저장된 초안 데이터가 불완전합니다.');
        Object.entries(stores).forEach(([key,store])=>store.restore(data[key]));
        historyRef.current?.dispose();
        historyRef.current=createEditorHistory(stores,{onChange:setHistoryStatus,group:()=>historyGroup.current});
        setHistoryStatus(historyRef.current.status());onDirtyChange(true);
      }
      ready=true;setDraftReady(true);setDraftStatus(record?.savedAt?`임시 저장 완료 (${new Date(record.savedAt).toLocaleString('ko-KR')})`:'로컬 임시 저장 준비됨');
    }).catch(error=>{if(!cancelled){setDraftReady(true);setDraftStatus(`임시 저장 사용 불가: ${error.message || '브라우저 저장소를 확인해 주세요.'}`);}});
    const pagehide=()=>{if(timer || pendingText.current)write();};
    window.addEventListener('pagehide',pagehide);
    return ()=>{window.removeEventListener('pagehide',pagehide);if(timer)write();cancelled=true;clearTimeout(timer);unsub.forEach(stop=>stop());scheduleDraft.current=()=>{};saveDraftNow.current=()=>{};};
  }, [onDirtyChange]);
  useEffect(() => {
    if (!frameDocument) return;
    frameDocument.body.classList.toggle('is-preview-mode', mode === 'preview');
    frameDocument.querySelectorAll('.jt-explore-card,.jt-featured-card').forEach(item => { item.draggable = mode === 'edit'; });
  }, [mode, frameDocument, cards]);
  useEffect(() => {
    if (!frameDocument || mode !== 'edit') return;
    // Block browser navigation even when an editable child is nested inside a
    // link, including keyboard-generated and middle-button clicks. Do not stop
    // propagation: the existing editor selection and caret handling still run.
    const blockNavigation = event => {
      if (event.target instanceof frameDocument.defaultView.Element && event.target.closest('a[href],area[href]')) event.preventDefault();
    };
    const blockSubmit = event => event.preventDefault();
    frameDocument.addEventListener('click', blockNavigation, true);
    frameDocument.addEventListener('auxclick', blockNavigation, true);
    frameDocument.addEventListener('submit', blockSubmit, true);
    return () => {
      frameDocument.removeEventListener('click', blockNavigation, true);
      frameDocument.removeEventListener('auxclick', blockNavigation, true);
      frameDocument.removeEventListener('submit', blockSubmit, true);
    };
  }, [frameDocument, mode]);
  useLayoutEffect(() => {
    if (!frameDocument) return;
    const sync = () => {
      const head = frameDocument.head;
      head.querySelectorAll('[data-preview-copied]').forEach(node => node.remove());
      document.head.querySelectorAll('style,link[rel="stylesheet"]').forEach(node => {
        const copy = node.cloneNode(true);
        copy.setAttribute('data-preview-copied', '');
        if (node.tagName === 'LINK') copy.href = node.href;
        head.appendChild(copy);
      });
      frameDocument.documentElement.style.fontSize = document.documentElement.style.fontSize;
      frameDocument.documentElement.dataset.jtFont = document.documentElement.dataset.jtFont || 'pretendard';
    };
    sync();
    const headObserver = new MutationObserver(sync);
    const rootObserver = new MutationObserver(sync);
    headObserver.observe(document.head, {childList:true, subtree:true, characterData:true});
    rootObserver.observe(document.documentElement, {attributes:true, attributeFilter:['style','data-jt-font']});
    return () => { headObserver.disconnect(); rootObserver.disconnect(); };
  }, [frameDocument]);
  const anchor = selection?.selector ? frameDocument?.querySelector(selection.selector) : null;
  const selected = selection && anchor ? {...selection, element:anchor} : null;
  const card = selected?.kind === 'card' ? anchor : null;
  const navigationLink = anchor?.closest('.jt-explore-card,.jt-featured-card') ? null : anchor?.closest('a[href]');
  const navigationTarget = navigationLink ? resolveEditorDestination(navigationLink.getAttribute('href'), window.location.origin, editorPage, appPrograms, digitalItems, galleryItems) : null;
  useLayoutEffect(() => {
    if (!navigationLink || !navigationTarget || mode !== 'edit' || !frameDocument || !active) { setNavigationPosition(previous=>previous.visible?{...previous,visible:false}:previous); return; }
    const update=()=>{
      const box=navigationLink.getBoundingClientRect(), view=frameDocument.defaultView;
      const visible=box.bottom>0 && box.right>0 && box.top<view.innerHeight && box.left<view.innerWidth;
      const next={left:Math.max(0,Math.min(view.innerWidth-88,box.right-88)),top:Math.max(0,Math.min(view.innerHeight-44,box.top-44)),visible};
      setNavigationPosition(previous=>previous.left===next.left && previous.top===next.top && previous.visible===next.visible?previous:next);
    };
    update();
    frameDocument.defaultView.addEventListener('scroll',update,true);
    frameDocument.defaultView.addEventListener('resize',update);
    return ()=>{frameDocument.defaultView.removeEventListener('scroll',update,true);frameDocument.defaultView.removeEventListener('resize',update);};
  },[navigationLink, navigationTarget?.path, mode, frameDocument, active, viewport, editorPage]);
  function navigateInEditor() {
    if(!navigationTarget)return;
    if(!navigationTarget.available){window.alert('이 페이지의 시각 편집 기능은 준비 중입니다.');return;}
    if(anchor?.isContentEditable)commitText(anchor);
    flushPendingText();setSelected(null);
    if(navigationTarget.id)setManagedId(navigationTarget.id);
    setEditorPage(navigationTarget.path);
  }
  useLayoutEffect(() => {
    if (!anchor || !active) return;
    const update = () => {
      if (!anchor.isConnected) return;
      const inner = anchor.getBoundingClientRect();
      const outer = frame.current?.getBoundingClientRect();
      if (!outer) return;
      const rect = { left: outer.left + inner.left, right: outer.left + inner.right, top: outer.top + inner.top, bottom: outer.top + inner.bottom };
      const container = preview.current?.getBoundingClientRect();
      if (!container) return;
      const clip = {left:Math.max(0,outer.left,container.left),right:Math.min(window.innerWidth,outer.right,container.right),top:Math.max(0,outer.top,container.top),bottom:Math.min(window.innerHeight,outer.bottom,container.bottom)};
      const visible = rect.bottom > clip.top && rect.top < clip.bottom && rect.right > clip.left && rect.left < clip.right;
      const tool = floating.current?.getBoundingClientRect();
      const w = tool?.width || 320, h = tool?.height || 120;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - w - 8));
      const above = rect.top - h - 8;
      const below = rect.bottom + 8;
      const top = above >= clip.top + 8 ? above : below + h <= clip.bottom - 8 ? below : Math.max(clip.top + 8, Math.min(below, clip.bottom - h - 8));
      setPosition({ left, top: Math.max(8, top), visible });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    frameDocument?.defaultView?.addEventListener('scroll', update, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); frameDocument?.defaultView?.removeEventListener('scroll', update, true); };
  }, [anchor, selected?.kind, viewport, fullscreen, frameDocument, active]);

  function reset() { resetting.current = true; pendingText.current=null; originals.current.clear(); heroStore.current.reset(); categoryStore.current.reset(); appProgramStore.current.reset(); digitalStore.current.reset(); galleryStore.current.reset(); aboutStore.current.reset(); brandStore.current.reset(); sharedStore.current.reset(); sectionsStore.current.reset(); setSelected(null); setGapX(''); setGapY(''); setImageSize(100); setRevision(value => value + 1); onDirtyChange(false); window.setTimeout(() => { resetting.current = false; }, 0); }
  function refreshCards() {}
  function select(event) {
    if(event.target.closest?.('[data-free-design],.free-design-panel,[data-free-design-picker]'))return;
    setActiveDesignId(null);
    const target = event.target;
    if (target.closest('[data-editor-nav-actions],[data-image-handles],[data-digital-add],[data-editor-category-add]')) return;
    if(suppressImageClick.current){suppressImageClick.current=false;event.preventDefault();event.stopPropagation();return;}
    if(suppressCategoryClick.current){suppressCategoryClick.current=false;event.preventDefault();event.stopPropagation();return;}
    if (mode === 'preview') {
      const link = target.closest('a');
      if (link) {
        event.preventDefault(); event.stopPropagation();
        const href = link.getAttribute('href') || '';
        if (href && validUrl(href)) {
          const url=new URL(href,window.location.origin + editorPage);
          if (link.target === '_blank') window.open(url.href,'_blank','noopener,noreferrer');
          else { flushPendingText(); Promise.resolve(saveDraftNow.current()).then(saved=>{if(saved)window.location.assign(url.href);}); }
        }
      }
      return;
    }
    const cardNavigate=target.closest('[data-card-navigate]') || target.closest('.jt-featured-card .jt-featured-link');
    const cardPencil=target.closest('[data-card-pencil]');
    if(cardNavigate || cardPencil) {
      event.preventDefault();event.stopPropagation();
      const card=(cardNavigate || cardPencil).closest('.jt-explore-card,.jt-featured-card');
      if(isCatalogPage && card?.dataset.programId)setManagedId(card.dataset.programId);
      const link=card?.matches('a') ? card : card?.querySelector('.jt-featured-link');
      if(cardPencil){if(cardPencil.dataset.cardPencil==='category')setSelected({kind:'card',element:card});else if(link){setLinkValue(link.getAttribute('href') || '');setLinkText(linkLabelText(link));setSelected({kind:'link',element:link});}return;}
      const destination=resolveEditorDestination(link?.getAttribute('href'),window.location.origin,editorPage,appPrograms,digitalItems,galleryItems);
      if(!destination)return;
      if(!destination.available){window.alert('이 페이지의 시각 편집 기능은 준비 중입니다.');return;}
      if(anchor?.isContentEditable)commitText(anchor);flushPendingText();setSelected(null);
      if(destination.id)setManagedId(destination.id);setEditorPage(destination.path);return;
    }
    if (target.isContentEditable) { if (target.closest('a[href],area[href]')) event.preventDefault(); event.stopPropagation(); return; }
    const galleryBatch=target.closest('[data-gallery-batch-insert]');if(isGalleryPage && galleryBatch){flushPendingText();event.preventDefault();event.stopPropagation();galleryBatchTarget.current={sectionId:galleryBatch.dataset.gallerySectionId,beforeId:galleryBatch.dataset.galleryBeforeId};galleryBatchPicker.current?.click();return;}
    if(isGalleryPage && target.closest('[data-gallery-insert]')){flushPendingText();return;}
    if(isGalleryPage && target.closest('[data-gallery-view-image],.jt-gallery-lightbox'))return;
    const blockSelect=target.closest('[data-gallery-block-select]');if(isGalleryPage && blockSelect){event.preventDefault();event.stopPropagation();setSelected({kind:'galleryBlock',element:blockSelect.closest('[data-gallery-block]')});return;}
    const galleryFilter=target.closest('[data-gallery-filter]');
    if(isGalleryPage && galleryFilter){if(target.closest('[data-gallery-category-edit]')){event.preventDefault();event.stopPropagation();setSelected({kind:'digitalCategory',element:galleryFilter});}return;}
    if(isGalleryPage && target.closest('audio,video'))return;
    const galleryVideo=target.closest('[data-gallery-video-edit]'),galleryAudio=target.closest('[data-gallery-audio-edit]');
    if(isGalleryPage && (galleryVideo || galleryAudio)){event.preventDefault();event.stopPropagation();const element=galleryVideo || galleryAudio,sectionId=element.closest('[data-detail-section-id]')?.dataset.detailSectionId,elementId=element.closest('[data-detail-element-id]')?.dataset.detailElementId,entry=managedProgram?.detail?.sections?.find(section=>section.id===sectionId)?.elements?.find(item=>item.id===elementId);setLinkValue(entry?.url || (!elementId?managedProgram?.detail?.videoUrl:'') || '');setSelected({kind:galleryVideo?'galleryVideo':'galleryAudio',element});return;}
    const digitalCategory=target.closest('[data-digital-category-id]');
    if (isCreativePage && digitalCategory) {
      event.preventDefault(); event.stopPropagation();
      setSelected({kind:'digitalCategory',element:digitalCategory});
      return;
    }
    event.preventDefault(); event.stopPropagation();
    const foundCard = target.closest('.jt-explore-card, .jt-featured-card');
    if(isCatalogPage && foundCard?.dataset.programId) setManagedId(foundCard.dataset.programId);
    const image = target.closest('img');
    if (image) {
      if (!originals.current.has(elementSelector(image))) originals.current.set(elementSelector(image), { src: image.getAttribute('src'), width: image.style.width, maxWidth: image.style.maxWidth, visibility: image.style.visibility });
      const currentScale = Number.parseFloat(image.style.getPropertyValue('--editor-image-scale') || image.style.getPropertyValue('scale')) || 1;
      setImageSize(image.closest('[data-gallery-block]') ? Math.round(parseFloat(image.style.width)||100) : Math.round(currentScale * 100)); setSelected({ kind: 'image', element: image }); return;
    }
    const placeholder = target.closest('.jt-featured-icon,.jt-detail-image,.jt-detail-empty-image');
    if (placeholder) { setSelected({kind:'placeholder', element:placeholder}); return; }
    const directButton=target.closest('a.jt-primary,a.jt-secondary,a[data-detail-element-id],a[data-program-detail-link]');
    if(directButton){setLinkValue(directButton.getAttribute('href') || '');setLinkText(linkLabelText(directButton));setSelected({kind:'link',element:directButton});return;}
    const editableContainer = target.closest('h1,h2,h3,p,.jt-featured-status,.jt-footer small,.jt-card-body > span,.jt-card-top > span');
    const editable = editableContainer?.querySelector('[data-shared-text]') || editableContainer;
    if (editable) {
      const computed = getComputedStyle(editable);
      setFontSize(Math.round(parseFloat(computed.fontSize)) || '');
      editable.contentEditable = 'true';
      setSelected({ kind: 'text', element: editable });
      editable.focus(); return;
    }
    const link = target.closest('a');
    if (foundCard && (!link || link === foundCard)) {
      setSelected({kind:'card', element:foundCard});
      return;
    }
    if (link) {
      if (!link.matches('.jt-logo,.jt-footer-logo,.jt-primary,.jt-secondary,.jt-featured-link,.jt-text-link')) {
        const label = link.querySelector('[data-shared-label]') || link;
        const computed = getComputedStyle(link);
        setFontSize(Math.round(parseFloat(computed.fontSize)) || '');
        label.contentEditable = 'true';
        setSelected({kind:'text', element:label});
        label.focus();
        return;
      }
      setLinkValue(link.getAttribute('href') || '');
      setLinkText(linkLabelText(link));
      setSelected({ kind: 'link', element: link });
      return;
    }
    const section = target.closest('.jt-bottom,.jt-footer,.jt-featured-programs,.jt-section:has(> .jt-explore-grid)');
    if (section) setSelected({kind:'section',element:section}); else setSelected(null);
  }
  function describeText(element) {
    const digitalCategory=element.closest('[data-digital-category-id]');
    if(digitalCategory && element.matches('[data-digital-category-name]')) return {scope:'digitalCategory',id:digitalCategory.dataset.digitalCategoryId};
    element=element.closest('[data-hero-field],[data-category-field],[data-program-field],[data-brand-field],[data-section-field],[data-shared-field],[data-shared-link]') || element;
    const field=element.dataset.heroField;
    if (field === 'title' || field === 'description' || field === 'overline') return {scope:'hero',field};
    const categoryId=element.closest('[data-category-id]')?.dataset.categoryId;
    if(categoryId && element.dataset.categoryField) return {scope:'category',id:categoryId,field:element.dataset.categoryField};
    const programId=element.closest('[data-program-id]')?.dataset.programId;
    if(programId && element.dataset.programField) return {scope:'program',id:programId,field:element.dataset.programField,store:isAboutPage?'about':isGalleryPage?'gallery':isDigitalPage?'digital':'programs'};
    if(element.dataset.brandField) return {scope:'brand',field:element.dataset.brandField};
    const sectionId=element.closest('[data-section-id]')?.dataset.sectionId;
    if(sectionId && element.dataset.sectionField) return {scope:'section',id:sectionId,field:element.dataset.sectionField};
    if(element.dataset.sharedField==='footer-description') return {scope:'footer',field:'description'};
    if(element.dataset.sharedField==='footer-copyright') return {scope:'footer',field:'copyright'};
    const sharedLink=element.dataset.sharedLink;
    if(sharedLink && !sharedLink.endsWith('-brand')) {const [section,...parts]=sharedLink.split('-');return {scope:'sharedLink',section,id:parts.join('-')};}
    return null;
  }
  function persistText(target,runs) {
    if(!target) return;
    const {scope,id,field}=target;
    if(scope==='digitalCategory') updateDigitalCategory(id,{name:plainText(runs)});
    else if(scope==='hero') heroStore.current.update({[field]:runs});
    else if(scope==='category') categoryStore.current.update(id,{[field]:runs});
    else if(scope==='program') {
      const store=({about:aboutStore.current,gallery:galleryStore.current,digital:digitalStore.current,programs:appProgramStore.current})[target.store] || [aboutStore.current,galleryStore.current,digitalStore.current,appProgramStore.current].find(candidate=>candidate.getSnapshot().some(entry=>entry.id===id));
      const item=store?.getSnapshot().find(entry=>entry.id===id);if(!item)return;
      if(field.startsWith('detail:')){const parts=field.split(':'),sections=Array.isArray(item.detail?.sections)?item.detail.sections:getDetailSections(item);store.update(id,{detail:{...item.detail,sections:sections.map(section=>section.id!==parts[1]?section:parts.length===3?{...section,title:plainText(runs)}:{...section,elements:(section.elements || []).map(element=>element.id===parts[2]?{...element,text:runs}:element)})}});}
      else if(field.startsWith('meta:'))store.update(id,{detail:{...item.detail,[field.slice(5)]:runs}});
      else store.update(id,{[field]:runs});
    }
    else if(scope==='brand') brandStore.current.update({[field]:runs});
    else if(scope==='section') sectionsStore.current.update(id,{[field]:runs});
    else if(scope==='footer') sharedStore.current.updateSection('footer',{[field]:runs});
    else if(scope==='sharedLink') sharedStore.current.updateLink(target.section,id,{label:runs});
  }
  function flushPendingText() {
    if (!pendingText.current) return;
    const {target,runs}=pendingText.current;
    pendingText.current=null;
    persistText(target,runs);
  }
  function commitText(element) {
    if(!element?.isContentEditable) return;
    element.contentEditable = 'false';
    if(!pendingText.current) return;
    pendingText.current=null;
    persistText(describeText(element),readHeroText(element));
  }
  useEffect(() => { if (!active) flushPendingText(); }, [active]);
  function finish(event) {
    if (!floating.current?.contains(event.relatedTarget)) commitText(event.target);
  }
  function keyDown(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229 || !event.target.isContentEditable) return;
    event.preventDefault();
    event.target.ownerDocument.execCommand('insertLineBreak');
  }
  function addGalleryFiles(files,sectionId,beforeId) {
    flushPendingText();const id=managedProgram?.id;if(!id || !files?.length)return;
    const allowed=[];
    for(const file of files){const type=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':null;if(!type || file.size>50*1024*1024 || (type!=='image' && !document.createElement(type).canPlayType(file.type))){window.alert('지원되는 이미지·영상·음악 파일만 등록할 수 있으며, 파일당 최대 크기는 50MB입니다.');continue;}allowed.push({file,type});}
    if(!allowed.length)return;
    const groupId=allowed.filter(entry=>entry.type==='image').length>1?crypto.randomUUID():null;const entries=allowed.map(({file,type})=>{const url=URL.createObjectURL(file);urls.current.push(url);imageFiles.current.set(url,file);return {id:crypto.randomUUID(),type,url,text:'',visible:true,...(type==='image' && groupId?{groupId}:{})};});
    updateDetails(id,sections=>{let next=[...sections],section=next.find(item=>item.id===sectionId) || next.at(-1);if(!section){section={id:crypto.randomUUID(),title:'',visible:true,hideWhenEmpty:false,elements:[]};next.push(section);}const elements=[...(section.elements || [])],at=beforeId?elements.findIndex(item=>item.id===beforeId):-1;elements.splice(at<0?elements.length:at,0,...entries);return next.map(item=>item.id===section.id?{...item,elements}:item);});
  }
  function replaceGalleryMedia(event) {
    const file=event.target.files?.[0],target=galleryMediaTarget.current;event.target.value='';
    if(!file || !target)return;
    if(!file.type.startsWith(target.kind+'/') || !document.createElement(target.kind).canPlayType(file.type)){window.alert('이 브라우저에서 재생할 수 있는 영상 또는 음악 파일을 선택해 주세요.');return;}
    if(file.size>50*1024*1024){window.alert('로컬 임시 저장은 파일당 50MB까지 지원합니다.');return;}
    const url=URL.createObjectURL(file);urls.current.push(url);imageFiles.current.set(url,file);
    if(target.elementId)updateDetailElement(target.programId,target.sectionId,target.elementId,{url});
    else {const item=programStore.current.getSnapshot().find(entry=>entry.id===target.programId);if(item)programStore.current.update(item.id,{detail:{...item.detail,videoUrl:url}});}
    galleryMediaTarget.current=null;
  }
  function replaceImage(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file); urls.current.push(url);
    imageFiles.current.set(url,file);
    if (managedImageId.current) { const target=managedImageId.current; if(typeof target==='string') programStore.current.update(target,{iconUrl:url}); else updateDetailElement(target.programId,target.sectionId,target.elementId,{url}); managedImageId.current=null; event.target.value=''; return; }
    if (backgroundPending.current) {
      const hero = frameDocument?.querySelector('.jt-hero');
      if (hero) heroStore.current.update({backgroundImage:url});
      backgroundPending.current = false;
    } else if (selected?.kind === 'image' && anchor?.isConnected) {
      if (anchor.matches('.jt-hero-feature-image')) heroStore.current.update({image:{...heroStore.current.getSnapshot().image,src:url}});
      else if (anchor.closest('[data-category-id]')) categoryStore.current.update(anchor.closest('[data-category-id]').dataset.categoryId,{image:url});
      else if (anchor.dataset.detailElementId && anchor.closest('[data-detail-section-id]')) updateDetailElement(anchor.closest('[data-program-id]').dataset.programId,anchor.closest('[data-detail-section-id]').dataset.detailSectionId,anchor.dataset.detailElementId,{url});
      else if (anchor.closest('[data-program-id]')) programStore.current.update(anchor.closest('[data-program-id]').dataset.programId,{iconUrl:url});

    }
    else if (selected?.kind === 'placeholder' && anchor?.isConnected) {
      const wrapper=anchor;
      const id=wrapper.closest('[data-program-id]')?.dataset.programId;
      if(id && wrapper.dataset.detailElementId && wrapper.closest('[data-detail-section-id]')) { const sectionId=wrapper.closest('[data-detail-section-id]').dataset.detailSectionId,elementId=wrapper.dataset.detailElementId;updateDetailElement(id,sectionId,elementId,{url});requestAnimationFrame(()=>{const image=frameDocument?.querySelector(`img[data-detail-element-id="${CSS.escape(elementId)}"]`);if(image){originals.current.set(elementSelector(image),{src:null,width:'',maxWidth:'',visibility:''});setSelected({kind:'image',element:image});}}); }
      else if(id) { programStore.current.update(id,{iconUrl:url}); requestAnimationFrame(()=>{const image=wrapper.querySelector('img');if(image){originals.current.set(elementSelector(image),{src:null,width:'',maxWidth:'',visibility:''});setSelected({kind:'image',element:image});}}); }

    }
    event.target.value = '';
  }
  function changeLink() {
    const value = linkValue.trim();
    if (!validUrl(value)) { window.alert('올바른 내부 주소 또는 http/https 주소를 입력하세요.'); return; }
    if (anchor.getAttribute('href') === '/admin' && value !== '/admin') { window.alert('관리자 접근 경로는 유지해야 합니다.'); return; }
    const heroButton = anchor.dataset.heroButton;
    if (heroButton) {
      const buttons = heroStore.current.getSnapshot().buttons;
      heroStore.current.update({buttons:{...buttons,[heroButton]:{label:linkText,href:value}}});
    }
    if (anchor.dataset.categoryId) categoryStore.current.update(anchor.dataset.categoryId,{href:value});
    const programId=anchor.closest('[data-program-id]')?.dataset.programId;
    if(programId && anchor.dataset.programDetailLink) {const item=programStore.current.getSnapshot().find(entry=>entry.id===programId),key=anchor.dataset.programDetailLink;if(item)programStore.current.update(programId,{detail:{...item.detail,[key]:value,[key+'Label']:linkText}});}
    else if(programId && anchor.dataset.detailElementId && anchor.closest('[data-detail-section-id]')) updateDetailElement(programId,anchor.closest('[data-detail-section-id]').dataset.detailSectionId,anchor.dataset.detailElementId,{url:value,text:linkText});
    else if(programId && anchor.matches('.jt-featured-link')) programStore.current.update(programId,{[isCatalogPage?'catalogHref':'href']:value,linkLabel:linkText});
    if(anchor.dataset.brandStyle==='button') brandStore.current.update({button:{label:linkText,href:value}});
    const sharedLink=anchor.dataset.sharedLink;
    if(sharedLink) {
      const [section,...parts]=sharedLink.split('-'),id=parts.join('-');
      if(id==='brand') sharedStore.current.updateSection(section,{brand:linkText,href:value});
      else sharedStore.current.updateLink(section,id,{href:value,...(!selected.linkOnly?{label:linkText}:{})});
    }
    setSelected(null);
  }
  function updateDigitalCategory(id,patch) {
    const section=sectionsStore.current.getSnapshot()[catalogKey];
    const list=section?.catalogCategories || categoryDefaults;
    sectionsStore.current.update(catalogKey,{catalogCategories:list.map(item=>item.id===id?{...item,...patch}:item)});
  }
  function setDigitalCategoryStyle(id,patch) {
    const item=(sectionsStore.current.getSnapshot()[catalogKey]?.catalogCategories || categoryDefaults).find(entry=>entry.id===id);
    if(item) updateDigitalCategory(id,scopedFlatPatch(item,patch,'buttonStyle','deviceButtonStyles'));
  }
  const detailSections = item => isCreativePage ? (item?.detail?.sections || []) : getDetailSections(item);
  function updateDetails(id, change) {
    const item=programStore.current.getSnapshot().find(entry=>entry.id===id); if(!item)return;
    const sections=detailSections(item); const next=change(sections);
    programStore.current.update(id,{detail:{...item.detail,sections:next}});
  }
  function updateLegacyDetail(id,key,value) {
    const item=programStore.current.getSnapshot().find(entry=>entry.id===id); if(!item)return;
    const detail={...item.detail,[key]:value};
    if(Array.isArray(detail.sections)) detail.sections=detail.sections.map(section=>section.id==='legacy-'+key?{...section,elements:section.elements.map(element=>element.id==='legacy-element-'+key?{...element,text:value}:element)}:section);
    programStore.current.update(id,{detail});
  }
  function updateDetailElement(programId,sectionId,elementId,patch) {
    updateDetails(programId,sections=>sections.map(section=>section.id===sectionId?{...section,elements:section.elements.map(element=>element.id===elementId?{...element,...patch}:element)}:section));
  }
  function shift(items,id,direction) { const next=[...items],index=next.findIndex(item=>item.id===id),target=index+direction; if(index<0||target<0||target>=next.length)return next; [next[index],next[target]]=[next[target],next[index]]; return next; }
  function addCard(selector, cloneSource) {
    if (selector === '.jt-explore-grid') {
      categoryStore.current.add(cloneSource?.dataset.categoryId);
      setSelected(null);
      return;
    }
    if (selector === '.jt-featured-grid') {
      programStore.current.add(cloneSource?.dataset.programId);
      setSelected(null);
      return;
    }
  }
  function setVisibility(element, visible) { if(element.dataset.categoryId) categoryStore.current.update(element.dataset.categoryId,{visible}); else if(element.dataset.programId) programStore.current.update(element.dataset.programId,{visible});  if (!visible) { setSelected(null); } refreshCards(); }
  function deleteCard() {
    if (!card || !window.confirm('이 시험 화면에서 카드를 삭제할까요? 원본 이미지와 DB 데이터는 삭제되지 않습니다.')) return;
    if(card.dataset.categoryId) categoryStore.current.remove(card.dataset.categoryId); else if(card.dataset.programId) programStore.current.remove(card.dataset.programId);  setSelected(null); refreshCards();
  }
  function dragStart(event) {
    const galleryBlock=event.target.closest('[data-gallery-block]');if(isGalleryPage && galleryBlock && event.target.closest('[data-gallery-drag-handle]')){dragged.current={type:'galleryBlock',id:galleryBlock.dataset.galleryBlock,sectionId:galleryBlock.dataset.gallerySection};event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain','gallery-block');return;}
    const item = event.target.closest('.jt-explore-card, .jt-featured-card');
    const type = item?.dataset.categoryId ? 'category' : item?.dataset.programId ? 'program' : null;
    if (!type || event.target.isContentEditable) { event.preventDefault(); return; }
    dragged.current = {type, id:type === 'category' ? item.dataset.categoryId : item.dataset.programId};
    event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', 'card');
  }
  function drop(event) {
    if(event.target.closest?.('[data-free-design]'))return;
    if(isGalleryPage && isDetailPage && event.dataTransfer.files?.length && event.target.closest('.jt-detail-sections')){event.preventDefault();event.stopPropagation();const block=event.target.closest('[data-gallery-block]');addGalleryFiles(Array.from(event.dataTransfer.files),block?.dataset.gallerySection,block?.dataset.galleryBlock);return;}
    const block=event.target.closest('[data-gallery-block]'),sourceBlock=dragged.current;
    if(isGalleryPage && block && sourceBlock?.type==='galleryBlock'){
      event.preventDefault();event.stopPropagation();flushPendingText();const targetId=block.dataset.galleryBlock,targetSection=block.dataset.gallerySection;
      if(targetId!==sourceBlock.id && managedProgram){
        const item=programStore.current.getSnapshot().find(entry=>entry.id===managedProgram.id),sections=detailSections(item);
        const source=sections.find(section=>section.id===sourceBlock.sectionId),entry=source?.elements?.find(element=>element.id===sourceBlock.id);
        const destination=sections.find(section=>section.id===targetSection);
        if(item && entry && destination?.elements?.some(element=>element.id===targetId)){
          const clean=sections.map(section=>section.id===sourceBlock.sectionId?{...section,elements:section.elements.filter(element=>element.id!==entry.id)}:section);
          const after=event.clientY>block.getBoundingClientRect().top+block.getBoundingClientRect().height/2;
          const next=clean.map(section=>{if(section.id!==targetSection)return section;const elements=[...section.elements],index=elements.findIndex(element=>element.id===targetId);elements.splice(index+(after?1:0),0,entry);return {...section,elements};});
          const oldPrefix='detail:'+sourceBlock.sectionId+':'+entry.id+':',newPrefix='detail:'+targetSection+':'+entry.id+':';
          const moveStyles=fields=>Object.fromEntries(Object.entries(fields || {}).map(([key,value])=>[key.startsWith(oldPrefix)?newPrefix+key.slice(oldPrefix.length):key,value]));
          programStore.current.update(item.id,{detail:{...item.detail,sections:next},fieldStyles:moveStyles(item.fieldStyles),deviceFieldStyles:Object.fromEntries(Object.entries(item.deviceFieldStyles || {}).map(([device,styles])=>[device,moveStyles(styles)]))});
        }
      }dragged.current=null;setSelected(null);return;
    }
    const target = event.target.closest('.jt-explore-card, .jt-featured-card');
    const source = dragged.current;
    const type = target?.dataset.categoryId ? 'category' : target?.dataset.programId ? 'program' : null;
    const targetId = type === 'category' ? target.dataset.categoryId : target?.dataset.programId;
    if (!source || type !== source.type || !targetId || targetId === source.id) return;
    event.preventDefault(); event.stopPropagation();
    const rect = target.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2 || (Math.abs(event.clientY - (rect.top + rect.height / 2)) < rect.height / 3 && event.clientX > rect.left + rect.width / 2);
    if(type==='category') categoryStore.current.move(source.id,targetId,after); else if(editorPage==='/') programStore.current.moveHome(source.id,targetId,after); else programStore.current.move(source.id,targetId,after);
    dragged.current = null; setSelected(null);
  }
  function moveCard(direction) {
    if (!card?.parentElement) return;
    const sibling = direction < 0 ? card.previousElementSibling : card.nextElementSibling;
    if (!sibling) return;
    if(card.dataset.categoryId && sibling.dataset.categoryId) categoryStore.current.move(card.dataset.categoryId,sibling.dataset.categoryId,direction>0);
    else if(card.dataset.programId && sibling.dataset.programId) (editorPage==='/' ? programStore.current.moveHome : programStore.current.move)(card.dataset.programId,sibling.dataset.programId,direction>0);

    setSelected(null);
  }
  function styleCard(property, value) {
    if (!card) return;
    const targets = applyAllCards ? card.parentElement.querySelectorAll(card.classList.contains('jt-explore-card') ? '.jt-explore-card' : '.jt-featured-card') : [card];
    targets.forEach(item => { if(item.dataset.categoryId) {const entry=categoryStore.current.getSnapshot().find(x=>x.id===item.dataset.categoryId); categoryStore.current.update(item.dataset.categoryId,scopedFlatPatch(entry,{[property]:value},'cardStyle','deviceCardStyles'));} else if(item.dataset.programId) {const entry=programStore.current.getSnapshot().find(x=>x.id===item.dataset.programId);programStore.current.update(item.dataset.programId,scopedFlatPatch(entry,{[property]:value},'cardStyle','deviceCardStyles'));} });
  }
  function resetCardStyle() {
    if(styleScope!=='common') {
      const targets=applyAllCards?card.parentElement.querySelectorAll(card.classList.contains('jt-explore-card')?'.jt-explore-card':'.jt-featured-card'):[card];
      targets.forEach(element=>{const store=element.dataset.categoryId?categoryStore.current:programStore.current;const id=element.dataset.categoryId || element.dataset.programId;const item=store.getSnapshot().find(entry=>entry.id===id);store.update(id,{deviceCardStyles:{...item.deviceCardStyles,[styleScope]:{}}});});
      return;
    }
    ['backgroundColor','borderColor','borderWidth','borderRadius','boxShadow'].forEach(property => styleCard(property, ''));
  }
  function footerMenu(action) {
    const link = selected?.kind === 'link' ? anchor : null;
    const list = link?.closest('.jt-footer-links');
    if (!list) return;
    const sharedId=link.dataset.sharedLink?.replace(/^footer-/,'');
    if(sharedId) {
      if(action==='add') sharedStore.current.addFooterLink(sharedId);
      else if(action==='delete') { if(sharedId==='admin') {window.alert('관리자 메뉴는 삭제할 수 없습니다.');return;} if(window.confirm('이 시험 화면의 메뉴를 삭제할까요?')) {sharedStore.current.removeFooterLink(sharedId);setSelected(null);} }
      else sharedStore.current.moveFooterLink(sharedId,action==='up'?-1:1);
      return;
    }
  }
  const scopedGroupPatch=(item,field,patch,commonKey,deviceKey)=>patchScopedGroup(item,field,patch,commonKey,deviceKey,styleScope);
  const scopedFlatPatch=(item,patch,commonKey,deviceKey)=>patchScopedFlat(item,patch,commonKey,deviceKey,styleScope);
  const setGridGap=(property,value)=>{
    for(const id of ['categories','programs']){
      const section=sectionsStore.current.getSnapshot()[id];
      const key=styleScope==='common'?'gridStyle':'deviceGridStyles';
      const styles=styleScope==='common'?{...section[key]}:{...section[key]?.[styleScope]};
      if(value==='') delete styles[property]; else styles[property]=`${value}px`;
      if(styleScope==='common'){const devices=Object.fromEntries(Object.entries(section.deviceGridStyles || {}).map(([device,overrides])=>{const next={...overrides};delete next[property];return [device,next];}));sectionsStore.current.update(id,{[key]:styles,deviceGridStyles:devices});} else sectionsStore.current.update(id,{[key]:{...section[key],[styleScope]:styles}});
    }
  };
  const setHeroStyles = (field,patch) => {
    const hero=heroStore.current.getSnapshot();
    heroStore.current.update(scopedGroupPatch(hero,field,patch,'styles','deviceStyles'));
  };
  const setHeroStyle = (field,property,value)=>setHeroStyles(field,{[property]:value});
  const setCategoryImageStyle = (element, patch) => {
    const id=element.closest('[data-category-id]')?.dataset.categoryId;
    if (!id) return false;
    const item=categoryStore.current.getSnapshot().find(entry=>entry.id===id);
    categoryStore.current.update(id,scopedGroupPatch(item,'image',patch,'fieldStyles','deviceFieldStyles'));
    return true;
  };
  const setProgramStyle = (id,field,patch) => {
    const item=programStore.current.getSnapshot().find(entry=>entry.id===id);
    if (!item) return;
    programStore.current.update(id,scopedGroupPatch(item,field,patch,'fieldStyles','deviceFieldStyles'));
  };
  const setSelectedImageStyle = patch => {
    if(!anchor)return;
    if(anchor.matches('.jt-hero-feature-image')) setHeroStyles('image',patch);
    else {const id=anchor.closest('[data-program-id]')?.dataset.programId;if(id)setProgramStyle(id,anchor.dataset.programStyle || 'image',patch);else setCategoryImageStyle(anchor,patch);}
  };
  imageInteraction.current={anchor,selected,styleScope,viewport,setSelectedImageStyle,setHeroStyles,setImageSize,setActiveStyleKeys};
  useLayoutEffect(()=>{
    if(!active || mode!=='edit' || !['image','mediaSize'].includes(selected?.kind) || !anchor || !frameDocument){setImageBox(null);return;}
    const view=frameDocument.defaultView;
    const update=()=>{if(!anchor.isConnected){setImageBox(null);return;}const box=anchor.getBoundingClientRect();const next={left:box.left,top:box.top,width:box.width,height:box.height,visible:box.bottom>0&&box.right>0&&box.top<view.innerHeight&&box.left<view.innerWidth};setImageBox(old=>old&&Object.keys(next).every(k=>old[k]===next[k])?old:next);};
    update();const resize=new ResizeObserver(update),mutation=new MutationObserver(update);resize.observe(anchor);mutation.observe(anchor,{attributes:true,attributeFilter:['style','src','class']});view.addEventListener('scroll',update,true);view.addEventListener('resize',update);
    return()=>{resize.disconnect();mutation.disconnect();view.removeEventListener('scroll',update,true);view.removeEventListener('resize',update);};
  },[active,mode,anchor,selected?.kind,frameDocument,viewport,frameGeneration]);
  useEffect(()=>{
    if(!frameDocument || !active || mode!=='edit')return;
    const down=event=>{
      const state=imageInteraction.current, target=event.target,handle=target.closest?.('[data-image-resize],[data-media-move]');
      if(!state?.anchor || !['image','mediaSize'].includes(state.selected?.kind) || event.button!==0 || event.detail>1 || (!handle && target!==state.anchor))return;
      const image=state.anchor, rect=image.getBoundingClientRect(), parent=image.parentElement?.getBoundingClientRect(), galleryBody=!!image.closest('[data-gallery-block]') && !!image.closest('.jt-detail-sections');
      const oldX=parseFloat(image.style.getPropertyValue('--jt-image-x'))||0,oldY=parseFloat(image.style.getPropertyValue('--jt-image-y'))||0;
      const scale=parseFloat(image.style.getPropertyValue('--editor-image-scale') || image.style.getPropertyValue('scale')) || 1;
      imageGesture.current={pointer:event.pointerId,startX:event.clientX,startY:event.clientY,oldX,oldY,oldMarginX:parseFloat(image.style.marginLeft)||0,oldMarginY:parseFloat(image.style.marginTop)||0,scale,rect,parent,startWidth:Math.max(galleryBody?5:20,Math.min(100,100*rect.width/(parent?.width || rect.width))),direction:handle?.dataset.imageResize || 'move',galleryBody,moved:false,target};
      historyGroup.current='gesture:'+crypto.randomUUID();
      try{target.setPointerCapture(event.pointerId);}catch{} event.preventDefault();event.stopPropagation();
    };
    const move=event=>{
      const gesture=imageGesture.current,state=imageInteraction.current;if(!gesture || event.pointerId!==gesture.pointer || !state?.anchor)return;
      const dx=event.clientX-gesture.startX,dy=event.clientY-gesture.startY;
      if(!gesture.moved && Math.hypot(dx,dy)<3)return;gesture.moved=true;
      if(gesture.direction==='move'){
        if(gesture.galleryBody){
          const available=Math.max(0,(gesture.parent?.width || gesture.rect.width)-gesture.rect.width);
          const x=Math.max(0,Math.min(available,gesture.oldMarginX+dx)),y=Math.max(0,Math.min(1000,gesture.oldMarginY+dy));
          state.setActiveStyleKeys(['margin-left','margin-top']);state.setSelectedImageStyle({'margin-left':Math.round(x)+'px','margin-top':Math.round(y)+'px',translate:'none'});event.preventDefault();event.stopPropagation();return;
        }
        // Keep the object close to its own layout area rather than allowing it to cover distant content.
        const maxX=Math.min(100,Math.max(20,(gesture.parent?.width || gesture.rect.width)*0.2));
        const maxY=Math.min(100,Math.max(20,(gesture.parent?.height || gesture.rect.height)*0.2));
        const x=Math.round(Math.max(-maxX,Math.min(maxX,gesture.oldX+dx))),y=Math.round(Math.max(-maxY,Math.min(maxY,gesture.oldY+dy)));
        state.setActiveStyleKeys(['--jt-image-x','--jt-image-y']);state.setSelectedImageStyle({'--jt-image-x':x+'px','--jt-image-y':y+'px',translate:'var(--jt-image-x, 0px) var(--jt-image-y, 0px)'});
      } else {
        const dir=gesture.direction,h=dir.includes('e')?dx/gesture.rect.width:dir.includes('w')?-dx/gesture.rect.width:0,v=dir.includes('s')?dy/gesture.rect.height:dir.includes('n')?-dy/gesture.rect.height:0;
        const delta=Math.abs(h)>=Math.abs(v)?h:v,hero=state.anchor.matches('.jt-hero-feature-image'),value=Math.max(50,Math.min(hero?120:150,Math.round(gesture.scale*(1+delta)*100))),scale=value/100;
        if(gesture.galleryBody){const width=Math.max(5,Math.min(100,Math.round(gesture.startWidth*(1+delta))));state.setSelectedImageStyle({width:width+'%','max-width':'100%',height:'auto',scale:'1','clip-path':'none'});state.setImageSize(width);}
        else if(state.selected?.kind==='mediaSize'){const width=Math.max(20,Math.min(100,Math.round(gesture.startWidth*(1+delta))));state.setSelectedImageStyle({width:width+'%','max-width':'100%',scale:'1','clip-path':'none'});state.setImageSize(width);}
        else if(hero)state.setHeroStyles('image',{'--editor-image-scale':String(scale),width:`${Math.min(100,value*0.88).toFixed(2)}%`,'max-width':'100%',scale:'1','clip-path':'none'});
        else {const inset=value>100?`${((1-1/scale)*50).toFixed(4)}%`:'0%';state.setSelectedImageStyle({scale:String(scale),'clip-path':value>100?`inset(${inset})`:'none'});}
        state.setActiveStyleKeys(gesture.galleryBody?['width','max-width','height','scale','clip-path']:state.selected?.kind==='mediaSize'?['width','max-width']:hero?['--editor-image-scale','width','max-width','scale','clip-path']:['scale','clip-path']);if(!gesture.galleryBody && state.selected?.kind!=='mediaSize')state.setImageSize(value);
      }
      event.preventDefault();event.stopPropagation();
    };
    const up=event=>{const gesture=imageGesture.current;if(!gesture || event.pointerId!==gesture.pointer)return;if(gesture.moved){suppressImageClick.current=true;setTimeout(()=>{suppressImageClick.current=false;},0);}imageGesture.current=null;historyGroup.current=null;};
    frameDocument.addEventListener('pointerdown',down,true);frameDocument.addEventListener('pointermove',move,true);frameDocument.addEventListener('pointerup',up,true);frameDocument.addEventListener('pointercancel',up,true);
    return()=>{frameDocument.removeEventListener('pointerdown',down,true);frameDocument.removeEventListener('pointermove',move,true);frameDocument.removeEventListener('pointerup',up,true);frameDocument.removeEventListener('pointercancel',up,true);imageGesture.current=null;historyGroup.current=null;};
  },[frameDocument,mode,active]);
  // A dedicated pointer handle avoids native image drag and cross-frame DnD conflicts.
  useEffect(()=>{
    if(!frameDocument || !active || mode!=='edit' || !isGalleryPage || !isDetailPage)return;
    let gesture=null;
    const clear=()=>frameDocument.querySelectorAll('[data-gallery-drop-target]').forEach(node=>node.removeAttribute('data-gallery-drop-target'));
    const down=event=>{const handle=event.target.closest?.('[data-gallery-drag-handle]'),block=handle?.closest('[data-gallery-block]');if(!block || event.button!==0)return;flushPendingText();gesture={pointer:event.pointerId,source:block.dataset.galleryBlock,section:block.dataset.gallerySection,x:event.clientX,y:event.clientY,moved:false};try{handle.setPointerCapture(event.pointerId);}catch{}event.preventDefault();event.stopPropagation();};
    const move=event=>{if(!gesture || event.pointerId!==gesture.pointer)return;if(!gesture.moved && Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<6)return;gesture.moved=true;clear();const target=frameDocument.elementFromPoint(event.clientX,event.clientY)?.closest('[data-gallery-block]');if(target && target.dataset.galleryBlock!==gesture.source){const rect=target.getBoundingClientRect();gesture.target=target.dataset.galleryBlock;gesture.targetSection=target.dataset.gallerySection;gesture.after=event.clientY>rect.top+rect.height/2;target.setAttribute('data-gallery-drop-target',gesture.after?'after':'before');}else gesture.target=null;event.preventDefault();};
    const up=event=>{if(!gesture || event.pointerId!==gesture.pointer)return;const current=gesture;gesture=null;clear();if(current.moved && current.target){const item=programStore.current.getSnapshot().find(entry=>entry.id===managedProgram?.id),patch=moveGalleryBlock(item,current.section,current.source,current.targetSection,current.target,current.after);if(patch)programStore.current.update(item.id,patch);setSelected(null);}event.preventDefault();event.stopPropagation();};
    frameDocument.addEventListener('pointerdown',down,true);frameDocument.addEventListener('pointermove',move,true);frameDocument.addEventListener('pointerup',up,true);frameDocument.addEventListener('pointercancel',up,true);
    return()=>{clear();frameDocument.removeEventListener('pointerdown',down,true);frameDocument.removeEventListener('pointermove',move,true);frameDocument.removeEventListener('pointerup',up,true);frameDocument.removeEventListener('pointercancel',up,true);};
  },[frameDocument,active,mode,isGalleryPage,isDetailPage,managedProgram?.id]);
  // Use pointer capture so category dragging also works across wrapped rows.
  useEffect(()=>{
    if(!frameDocument || !active || mode!=='edit')return;
    const clear=()=>frameDocument.querySelectorAll('[data-editor-category-drop]').forEach(node=>node.removeAttribute('data-editor-category-drop'));
    const down=event=>{
      const button=event.target.closest?.('[data-editor-category-id]');
      if(!button || !button.draggable || event.button!==0 || event.target.closest?.('[data-gallery-category-edit]'))return;
      categoryGesture.current={pointer:event.pointerId,id:button.dataset.editorCategoryId,scope:button.dataset.editorCategoryScope,startX:event.clientX,startY:event.clientY,moved:false,target:null,after:false};
      try{button.setPointerCapture(event.pointerId);}catch{}
      event.preventDefault();
    };
    const move=event=>{
      const gesture=categoryGesture.current;if(!gesture || gesture.pointer!==event.pointerId)return;
      if(!gesture.moved && Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)<6)return;
      gesture.moved=true;
      const target=frameDocument.elementFromPoint(event.clientX,event.clientY)?.closest('[data-editor-category-id]');
      clear();gesture.target=null;
      if(!target || target.dataset.editorCategoryScope!==gesture.scope || target.dataset.editorCategoryId===gesture.id)return;
      const box=target.getBoundingClientRect();gesture.target=target.dataset.editorCategoryId;gesture.after=event.clientX>=box.left+box.width/2;
      target.dataset.editorCategoryDrop=gesture.after?'after':'before';event.preventDefault();
    };
    const up=event=>{
      const gesture=categoryGesture.current;if(!gesture || gesture.pointer!==event.pointerId)return;
      clear();categoryGesture.current=null;
      if(!gesture.moved)return;
      suppressCategoryClick.current=true;setTimeout(()=>{suppressCategoryClick.current=false;},0);
      if(event.type==='pointercancel' || !gesture.target)return;
      const section=sectionsStore.current.getSnapshot()[gesture.scope],list=section?.catalogCategories || [];
      const next=reorderEditorCategory(list,gesture.id,gesture.target,gesture.after);
      if(next!==list)sectionsStore.current.update(gesture.scope,{catalogCategories:next});
      setSelected(null);
    };
    frameDocument.addEventListener('pointerdown',down,true);frameDocument.addEventListener('pointermove',move,true);frameDocument.addEventListener('pointerup',up,true);frameDocument.addEventListener('pointercancel',up,true);
    return()=>{frameDocument.removeEventListener('pointerdown',down,true);frameDocument.removeEventListener('pointermove',move,true);frameDocument.removeEventListener('pointerup',up,true);frameDocument.removeEventListener('pointercancel',up,true);clear();categoryGesture.current=null;};
  },[frameDocument,active,mode]);
  const imageDoubleClick=event=>{
    if(mode!=='edit' || event.target.closest?.('[data-free-design]'))return;
    const media=event.target.closest?.('video,audio,[data-gallery-video-edit],[data-gallery-audio-edit]');
    if(isGalleryPage && media){const id=media.closest('[data-program-id]')?.dataset.programId,sectionId=media.closest('[data-detail-section-id]')?.dataset.detailSectionId,elementId=media.closest('[data-detail-element-id]')?.dataset.detailElementId;if(id){event.preventDefault();event.stopPropagation();galleryMediaTarget.current={programId:id,sectionId,elementId,kind:media.matches('audio,[data-gallery-audio-edit]')?'audio':'video'};galleryMediaPicker.current?.click();}return;}
    const target=event.target.closest?.('img,.jt-featured-icon,.jt-detail-image,.jt-detail-empty-image');
    if(!target)return;
    event.preventDefault();event.stopPropagation();managedImageId.current=null;backgroundPending.current=false;
    if(target.matches('img'))setSelected({kind:'image',element:target});else setSelected({kind:'placeholder',element:target});
    picker.current?.click();
  };
  const setBrandStyle = (field,patch)=>{const item=brandStore.current.getSnapshot();brandStore.current.update(scopedGroupPatch(item,field,patch,'styles','deviceStyles'));};
  const setSectionBackground = (element,value)=>{
    if(element.dataset.brandId) {const item=brandStore.current.getSnapshot();brandStore.current.update(scopedFlatPatch(item,{background:value},'sectionStyle','deviceSectionStyles'));}
    else if(element.dataset.sectionId) {const id=element.dataset.sectionId,item=sectionsStore.current.getSnapshot()[id];sectionsStore.current.update(id,scopedFlatPatch(item,{background:value},'sectionStyle','deviceSectionStyles'));}
    else if(element.dataset.sharedSection==='footer') {const item=sharedStore.current.getSnapshot().footer;sharedStore.current.updateSection('footer',scopedFlatPatch(item,{background:value},'sectionStyle','deviceSectionStyles'));}
  };
  const setFooterTheme = patch=>{
    const item=sharedStore.current.getSnapshot().footer;
    if(styleScope==='common') {const deviceTheme=Object.fromEntries(Object.entries(item.deviceTheme || {}).map(([device,theme])=>{const next={...theme};for(const key of Object.keys(patch)) delete next[key];return [device,next];}));sharedStore.current.updateSection('footer',{...patch,deviceTheme});}
    else sharedStore.current.updateSection('footer',{deviceTheme:{...item.deviceTheme,[styleScope]:{...item.deviceTheme?.[styleScope],...patch}}});
  };
  const deviceScope=styleScope==='common' ? viewport : styleScope;
  const clearDeviceGroup=(item,key,field)=>{
    const buckets={...item[key]}, group={...buckets[deviceScope]}, fieldStyles={...group[field]};
    for(const property of effectiveStyleKeys || []) delete fieldStyles[property];
    group[field]=fieldStyles;
    buckets[deviceScope]=group;
    return {[key]:buckets};
  };
  const clearDeviceFlat=(styles)=>{const result={...styles};for(const property of effectiveStyleKeys || []) delete result[property];return result;};
  const identifyStyleControl=(element)=>{
    const labelElement=element.closest('label');
    const label=Array.from(labelElement?.childNodes || []).filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('').trim();
    if(element.type==='checkbox') return;
    let keys;
    if(selected?.kind==='digitalCategory') keys=({'글꼴':['fontFamily'],'글자 크기':['fontSize'],'글자 굵기':['fontWeight'],'버튼 배경':['backgroundColor'],'버튼 글자색':['color'],'테두리 색상':['borderColor'],'테두리 두께':['borderWidth'],'둥글기':['borderRadius']})[label];
    else if(label.startsWith('정렬') && selected?.kind==='image') keys=['--jt-image-x'];
    else if(label.startsWith('가로 위치') && selected?.kind==='image') keys=['--jt-image-x'];
    else if(label.startsWith('세로 위치') && selected?.kind==='image') keys=['--jt-image-y'];
    else if(label.startsWith('크기') && selected?.kind==='image') keys=anchor.matches('.jt-hero-feature-image')?['--editor-image-scale','width','max-width','scale','clip-path']:['scale','clip-path'];
    else {const map={'글꼴':['font-family'],'크기':['font-size'],'굵기':['font-weight'],'색상':['color'],'정렬':['text-align'],'버튼 배경':['background-color'],'버튼 글자색':['color'],'버튼 둥글기':['border-radius'],'카드 배경':['backgroundColor'],'테두리 색상':['borderColor'],'테두리 두께':['borderWidth'],'둥글기':['borderRadius'],'그림자':['boxShadow'],'배경색':['background'],'글자색':['textColor'],'구분선':['lineColor']};keys=map[label];}
    if(keys) setActiveStyleKeys(keys);
  };
  const clearSelectedDeviceStyle=()=>{
    if(!anchor || !effectiveStyleKeys?.length)return;
    const element=anchor.closest('[data-hero-field],[data-category-field],[data-program-field],[data-brand-field],[data-section-field],[data-shared-style]') || anchor;
    const digitalCategoryId=anchor.closest('[data-digital-category-id]')?.dataset.digitalCategoryId;
    if(digitalCategoryId){const item=(sectionsStore.current.getSnapshot()[catalogKey]?.catalogCategories || categoryDefaults).find(entry=>entry.id===digitalCategoryId);if(item)updateDigitalCategory(digitalCategoryId,{deviceButtonStyles:{...item.deviceButtonStyles,[deviceScope]:clearDeviceFlat(item.deviceButtonStyles?.[deviceScope])}});return;}
    const categoryId=element.closest('[data-category-id]')?.dataset.categoryId;
    const programId=element.closest('[data-program-id]')?.dataset.programId;
    if(card?.dataset.categoryId || (categoryId && selected.kind==='card')) {
      const id=card?.dataset.categoryId || categoryId,item=categoryStore.current.getSnapshot().find(x=>x.id===id);
      categoryStore.current.update(id,{deviceCardStyles:{...item.deviceCardStyles,[deviceScope]:clearDeviceFlat(item.deviceCardStyles?.[deviceScope])}});return;
    }
    if(card?.dataset.programId || (programId && selected.kind==='card')) {
      const id=card?.dataset.programId || programId,item=programStore.current.getSnapshot().find(x=>x.id===id);
      programStore.current.update(id,{deviceCardStyles:{...item.deviceCardStyles,[deviceScope]:clearDeviceFlat(item.deviceCardStyles?.[deviceScope])}});return;
    }
    if(categoryId){const item=categoryStore.current.getSnapshot().find(x=>x.id===categoryId);const field=element.dataset.categoryField || (element.matches('img')?'image':null);if(field)categoryStore.current.update(categoryId,clearDeviceGroup(item,'deviceFieldStyles',field));return;}
    if(programId){const item=programStore.current.getSnapshot().find(x=>x.id===programId);const field=element.dataset.programField || (selected.kind==='mediaSize'?element.dataset.programStyle:null) || (element.matches('img')?(element.dataset.programStyle || 'image'):element.matches('.jt-featured-link,.jt-primary,.jt-secondary')?(element.dataset.programStyle || 'link'):null);if(field)programStore.current.update(programId,clearDeviceGroup(item,'deviceFieldStyles',field));return;}
    const heroField=element.dataset.heroField || (element.matches('.jt-hero-feature-image')?'image':element.dataset.heroButton?'button-'+element.dataset.heroButton:null);
    if(heroField){heroStore.current.update(clearDeviceGroup(heroStore.current.getSnapshot(),'deviceStyles',heroField));return;}
    const brandField=element.dataset.brandField || (element.dataset.brandStyle==='button'?'button':null);
    if(brandField){brandStore.current.update(clearDeviceGroup(brandStore.current.getSnapshot(),'deviceStyles',brandField));return;}
    if(element.dataset.brandId){const item=brandStore.current.getSnapshot();brandStore.current.update({deviceSectionStyles:{...item.deviceSectionStyles,[deviceScope]:clearDeviceFlat(item.deviceSectionStyles?.[deviceScope])}});return;}
    const sectionId=element.closest('[data-section-id]')?.dataset.sectionId;
    if(sectionId){const item=sectionsStore.current.getSnapshot()[sectionId],field=element.dataset.sectionField;if(field)sectionsStore.current.update(sectionId,clearDeviceGroup(item,'deviceStyles',field));else sectionsStore.current.update(sectionId,{deviceSectionStyles:{...item.deviceSectionStyles,[deviceScope]:clearDeviceFlat(item.deviceSectionStyles?.[deviceScope])}});return;}
    if(element.dataset.sharedSection==='footer'){const item=sharedStore.current.getSnapshot().footer;sharedStore.current.updateSection('footer',{deviceSectionStyles:{...item.deviceSectionStyles,[deviceScope]:clearDeviceFlat(item.deviceSectionStyles?.[deviceScope])},deviceTheme:{...item.deviceTheme,[deviceScope]:clearDeviceFlat(item.deviceTheme?.[deviceScope])}});return;}
    if(element.dataset.sharedStyle) sharedStore.current.updateStylePatch(clearDeviceGroup(sharedStore.current.getSnapshot(),'deviceFieldStyles',element.dataset.sharedStyle));
  };
  const modeledAnchor=anchor?.closest('[data-hero-field],[data-category-field],[data-program-field],[data-brand-field],[data-section-field],[data-shared-style]') || anchor;
  const canResetDeviceStyle=!!modeledAnchor && (selected.kind==='card' || selected.kind==='digitalCategory' || !!modeledAnchor.dataset.heroField || !!modeledAnchor.dataset.heroButton || modeledAnchor.matches('.jt-hero-feature-image') || !!modeledAnchor.dataset.categoryField || !!modeledAnchor.dataset.programField || !!modeledAnchor.closest('[data-category-id], [data-program-id]') || !!modeledAnchor.dataset.brandField || !!modeledAnchor.dataset.brandId || !!modeledAnchor.dataset.brandStyle || !!modeledAnchor.dataset.sectionField || !!modeledAnchor.dataset.sectionId || !!modeledAnchor.dataset.sharedStyle || modeledAnchor.dataset.sharedSection==='footer');
  const selectedDeviceOverrides=()=>{
    if(!modeledAnchor || !selected)return {};
    const digitalCategoryId=anchor?.closest('[data-digital-category-id]')?.dataset.digitalCategoryId;
    if(digitalCategoryId)return (sections[catalogKey]?.catalogCategories || categoryDefaults).find(item=>item.id===digitalCategoryId)?.deviceButtonStyles?.[deviceScope] || {};
    const categoryId=modeledAnchor.closest('[data-category-id]')?.dataset.categoryId;
    const programId=modeledAnchor.closest('[data-program-id]')?.dataset.programId;
    if(categoryId){const item=categories.find(entry=>entry.id===categoryId);if(selected.kind==='card')return item?.deviceCardStyles?.[deviceScope] || {};const field=modeledAnchor.dataset.categoryField || (modeledAnchor.matches('img')?'image':null);return item?.deviceFieldStyles?.[deviceScope]?.[field] || {};}
    if(programId){const item=programs.find(entry=>entry.id===programId);if(selected.kind==='card')return item?.deviceCardStyles?.[deviceScope] || {};const field=modeledAnchor.dataset.programField || (selected.kind==='mediaSize'?modeledAnchor.dataset.programStyle:null) || (modeledAnchor.matches('img')?(modeledAnchor.dataset.programStyle || 'image'):modeledAnchor.matches('.jt-featured-link,.jt-primary,.jt-secondary')?(modeledAnchor.dataset.programStyle || 'link'):null);return item?.deviceFieldStyles?.[deviceScope]?.[field] || {};}
    const heroField=modeledAnchor.dataset.heroField || (modeledAnchor.matches('.jt-hero-feature-image')?'image':modeledAnchor.dataset.heroButton?'button-'+modeledAnchor.dataset.heroButton:null);
    if(heroField)return hero.deviceStyles?.[deviceScope]?.[heroField] || {};
    const brandField=modeledAnchor.dataset.brandField || (modeledAnchor.dataset.brandStyle==='button'?'button':null);
    if(brandField)return brand.deviceStyles?.[deviceScope]?.[brandField] || {};
    if(modeledAnchor.dataset.brandId)return brand.deviceSectionStyles?.[deviceScope] || {};
    const sectionId=modeledAnchor.closest('[data-section-id]')?.dataset.sectionId;
    if(sectionId){const section=sections[sectionId];return modeledAnchor.dataset.sectionField ? section?.deviceStyles?.[deviceScope]?.[modeledAnchor.dataset.sectionField] || {} : section?.deviceSectionStyles?.[deviceScope] || {};}
    if(modeledAnchor.dataset.sharedSection==='footer')return {...shared.footer.deviceSectionStyles?.[deviceScope],...shared.footer.deviceTheme?.[deviceScope]};
    if(modeledAnchor.dataset.sharedStyle)return shared.deviceFieldStyles?.[deviceScope]?.[modeledAnchor.dataset.sharedStyle] || {};
    return {};
  };
  const selectedOverrides=selectedDeviceOverrides();
  const fallbackProperty=Object.keys(selectedOverrides)[0];
  const effectiveStyleKeys=activeStyleKeys?.length ? activeStyleKeys : fallbackProperty ? [fallbackProperty] : null;
  const hasSelectedOverride=hasStyleOverride(selectedOverrides,effectiveStyleKeys);
  const styleLabels={'--jt-image-x':'가로 위치','--jt-image-y':'세로 위치','margin-left':'정렬','font-family':'글꼴','font-size':'글자 크기','font-weight':'굵기',color:'색상','text-align':'정렬','--editor-image-scale':'이미지 크기',width:'이미지 크기',scale:'이미지 크기',visibility:'표시 여부',background:'배경색',backgroundColor:'카드 배경색',borderColor:'테두리 색상',borderWidth:'테두리 두께',borderRadius:'모서리',boxShadow:'그림자',textColor:'글자색',lineColor:'구분선','background-color':'배경색','border-radius':'모서리'};
  const currentStyleName=styleLabels[effectiveStyleKeys?.[0]] || '선택 스타일';
  const format = (property, value) => { if (selected?.kind === 'text') { const editAnchor=anchor; const targetAnchor=editAnchor.closest('[data-hero-field],[data-category-field],[data-program-field],[data-brand-field],[data-section-field],[data-shared-style]') || editAnchor; const cssProperty = property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`); const field = targetAnchor.dataset.heroField; const categoryId=targetAnchor.closest('[data-category-id]')?.dataset.categoryId; const categoryField=targetAnchor.dataset.categoryField; const programId=targetAnchor.closest('[data-program-id]')?.dataset.programId; const programField=targetAnchor.dataset.programField; const sectionId=targetAnchor.closest('[data-section-id]')?.dataset.sectionId; if (field) setHeroStyle(field, cssProperty, value); else if(categoryId && categoryField) {const item=categoryStore.current.getSnapshot().find(x=>x.id===categoryId);categoryStore.current.update(categoryId,scopedGroupPatch(item,categoryField,{[cssProperty]:value},'fieldStyles','deviceFieldStyles'));} else if(programId && programField) setProgramStyle(programId,programField,{[cssProperty]:value}); else if(targetAnchor.dataset.brandField) setBrandStyle(targetAnchor.dataset.brandField,{[cssProperty]:value}); else if(sectionId && targetAnchor.dataset.sectionField) {const item=sectionsStore.current.getSnapshot()[sectionId];sectionsStore.current.update(sectionId,scopedGroupPatch(item,targetAnchor.dataset.sectionField,{[cssProperty]:value},'styles','deviceStyles'));} else if(targetAnchor.dataset.sharedStyle) sharedStore.current.updateStylePatch(scopedGroupPatch(sharedStore.current.getSnapshot(),targetAnchor.dataset.sharedStyle,{[cssProperty]:value},'fieldStyles','deviceFieldStyles')); editAnchor.focus(); } };
  const frameScale = previewSize.width ? Math.min(1, previewSize.width / sizes[viewport]) : 1;
  const frameHeight = fullscreen && previewSize.height ? previewSize.height / frameScale : 800;

  if (!draftReady) return <section className="home-visual-editor home-visual-fullscreen"><p role="status">로컬 임시 저장본을 확인하는 중입니다.</p></section>;
  return <section className={`home-visual-editor ${fullscreen ? 'home-visual-fullscreen' : ''}`} onPointerDownCapture={e=>{if(e.target?.type!=='range')historyGroup.current=null;}}>
    <p>로컬 시험 화면입니다. 변경 내용은 이 기기에만 저장되며 공개되지 않습니다.</p>
    <div className="home-visual-toolbar home-visual-management" role="toolbar" aria-label="화면 관리">
      <button type="button" aria-pressed={mode === 'edit'} onClick={() => { setMode('edit'); setSelected(null); }}>✎ 편집 모드</button>
      <button type="button" aria-pressed={mode === 'preview'} onClick={() => { if (anchor?.isContentEditable) commitText(anchor); setSelected(null); setMode('preview'); }}>◉ 미리보기</button>
      <button type="button" onClick={() => { setSelected(null); setFullscreen(value => !value); }}>{fullscreen ? '↙ 기존 화면' : '↗ 전체화면'}</button>
      {testFrame && <button type="button" onClick={() => { if(anchor?.isContentEditable) commitText(anchor); flushPendingText(); setSelected(null); setFrameDocument(null); setFrameGeneration(value=>value+1); }}>시험: 프레임 재생성</button>}
      <button type="button" onClick={async()=>{if(await saveDraftNow.current())onExit();else if(window.confirm('임시 저장을 완료하지 못했습니다. 종료하면 저장되지 않은 변경 사항이 사라질 수 있습니다. 종료할까요?'))onExit();}}>✕ 편집 종료</button>
      <button type="button" className="home-visual-cancel" onClick={reset}>↶ 전체 편집 취소</button>
      <button type="button" onClick={() => saveDraftNow.current()}>임시 저장</button>
    </div>
    <p role="status" aria-live="polite">{draftStatus}</p>
    <div className="home-visual-workspace">
    <aside className={`home-visual-sidebar ${panelOpen ? 'is-open' : 'is-closed'}`} aria-label="편집 패널">
      <button className="home-visual-panel-toggle" type="button" aria-expanded={panelOpen} onClick={() => setPanelOpen(value=>!value)}>{panelOpen ? '◀ 편집 패널 접기' : '▶ 편집 패널 열기'}</button>
    <div className="home-visual-toolbar home-visual-controls" hidden={!panelOpen}>
      <div className="home-visual-control-group " role="group" aria-label="작업 이력">
        <span className="home-visual-group-title">↶ 작업 이력</span>
        <div className="home-visual-group-actions">
        <button type="button" disabled={!historyStatus.canUndo} onClick={()=>navigateHistory('undo')}>실행 취소 ↶</button>
        <button type="button" disabled={!historyStatus.canRedo} onClick={()=>navigateHistory('redo')}>다시 실행 ↷</button>
        </div>
      </div>
      <div className="home-visual-control-group " role="group" aria-label="기기 설정">
        <span className="home-visual-group-title">▣ 기기 설정</span>
        <div className="home-visual-group-actions">
        {[['desktop', 'PC'], ['tablet', '태블릿'], ['mobile', '모바일']].map(([value, label]) => <button key={value} type="button" aria-pressed={viewport === value} onClick={() => { setSelected(null); setViewport(value); setStyleScope(value); }}>{label}</button>)}
        </div>
      </div>
      <div className="home-visual-control-group home-visual-style-group" role="group" aria-label="스타일 설정">
        <span className="home-visual-group-title">◈ 스타일 설정</span>
        <div className="home-visual-group-actions">
        <label>스타일 적용 <select value={styleScope} onChange={e=>{const value=e.target.value,section=sectionsStore.current.getSnapshot().categories,grid=value==='common'?section.gridStyle:section.deviceGridStyles?.[value];setGapX(grid?.columnGap?.replace('px','') || '');setGapY(grid?.rowGap?.replace('px','') || '');setStyleScope(value);if(value!=='common'){setSelected(null);setViewport(value);}}}><option value="common">모든 기기에 적용</option><option value="desktop">PC만</option><option value="tablet">태블릿만</option><option value="mobile">모바일만</option></select></label>
        <button type="button" disabled={!canResetDeviceStyle || !hasSelectedOverride} title={canResetDeviceStyle && hasSelectedOverride ? `${({desktop:'PC',tablet:'태블릿',mobile:'모바일'})[deviceScope]}의 ${currentStyleName} 개별 설정만 해제합니다.` : effectiveStyleKeys?.length ? '선택한 항목에 이 기기의 개별 설정이 없습니다.' : '요소를 선택한 뒤 되돌릴 스타일 항목을 선택하세요.'} onClick={() => {clearSelectedDeviceStyle(); if(selected?.kind==='image') requestAnimationFrame(()=>setImageSize(Math.round((Number.parseFloat(anchor.style.getPropertyValue('--editor-image-scale') || anchor.style.getPropertyValue('scale')) || 1)*100)));}}>공통 스타일로 되돌리기</button>
        </div>
        <small>{effectiveStyleKeys?.length ? `${({desktop:'PC',tablet:'태블릿',mobile:'모바일'})[deviceScope]} ${currentStyleName}만 복귀` : '요소와 스타일 항목을 선택하세요'}</small>
      </div>
      <div className="home-visual-control-group home-visual-context" role="group" aria-label="선택 요소 설정">
        <span className="home-visual-group-title">✎ {selected ? ({digitalCategory:'카테고리 설정',text:'글자 설정',image:'이미지 설정',placeholder:'이미지 설정',card:'카드 설정',section:'영역 설정',link:'버튼 및 링크 설정'}[selected.kind] || '선택 요소 설정') : '글자 · 이미지 · 카드 설정'}</span>
        {!selected && <p>편집 화면에서 요소를 선택하면 해당 설정이 나타납니다.</p>}
        <div ref={setPanelTarget} />
      </div>
      {isHomePage && <div className="home-visual-control-group " role="group" aria-label="콘텐츠 추가">
        <span className="home-visual-group-title">＋ 콘텐츠 추가</span>
        <div className="home-visual-group-actions">
        <button type="button" onClick={() => addCard('.jt-explore-grid')}>카테고리 추가</button>
        <button type="button" onClick={() => addCard('.jt-featured-grid')}>프로그램 추가</button>
        </div>
      </div>}
      {isHomePage && managedProgram && <div className="home-visual-control-group program-editor-fields" role="group" aria-label="메인 대표 프로그램 관리">
        <span className="home-visual-group-title">▣ 메인 대표 프로그램</span>
        <label>대표 프로그램 선택 <select aria-label="메인 대표 프로그램 선택" value={managedProgram.id} onChange={e=>setManagedId(e.target.value)}>{programs.map(item=><option key={item.id} value={item.id}>{plainText(item.name)}</option>)}</select></label>
            <label><input type="checkbox" checked={managedProgram.homeVisible!==false} onChange={e=>programStore.current.update(managedProgram.id,{homeVisible:e.target.checked})}/> 메인 대표 프로그램에 표시</label>
            <div className="home-visual-group-actions">{[-1,1].map(direction=><button type="button" key={direction} disabled={!orderHomePrograms(programs)[orderHomePrograms(programs).findIndex(item=>item.id===managedProgram.id)+direction]} onClick={()=>{const ordered=orderHomePrograms(programs),target=ordered[ordered.findIndex(item=>item.id===managedProgram.id)+direction];if(target)programStore.current.moveHome(managedProgram.id,target.id,direction>0);}}>{direction<0?'메인에서 앞으로':'메인에서 뒤로'}</button>)}</div>
      </div>}
      {!isHomePage && <div className="home-visual-control-group" role="group" aria-label={isAboutPage ? 'JT 소개 관리' : isCatalogPage ? (isGalleryPage?'작품 목록 관리':isDigitalPage?'콘텐츠 목록 관리':'프로그램 목록 관리') : (isGalleryPage?'작품 상세 관리':isDigitalPage?'콘텐츠 상세 관리':'프로그램 상세 관리')}>
        <span className="home-visual-group-title">{isCatalogPage ? (isGalleryPage?'▣ 작품 목록 관리':isDigitalPage?'▣ 콘텐츠 목록 관리':'▣ 프로그램 목록 관리') : `▣ ${plainText(managedProgram?.name)} 상세 관리`}</span>
        <div className="program-editor-fields">
          {isCatalogPage && !isCreativePage && <details><summary>카테고리 관리</summary>
            <p>{isDigitalPage?'카테고리를 삭제해도 콘텐츠는 삭제되지 않습니다.':'기존 프로그램의 분야와 연결되며 삭제 시 프로그램은 삭제되지 않습니다.'}</p>
            {((sections[catalogKey]?.catalogCategories) ?? [...new Set(programs.map(item=>item.category ?? defaultHomePrograms.find(original=>original.id===item.id)?.category).filter(Boolean))].map(name=>({id:name,name,aliases:[]}))).map((category,index,all)=><div key={category.id} className="program-detail-element"><label>분야 이름<input value={category.name} onChange={e=>{const name=e.target.value;sectionsStore.current.update(catalogKey,{catalogCategories:all.map(item=>item.id===category.id?{...item,name,aliases:[...new Set([...(item.aliases || []),item.name])]}:item)});}}/></label>{isDigitalPage && <label><input type="checkbox" checked={category.visible!==false} onChange={e=>sectionsStore.current.update(catalogKey,{catalogCategories:all.map(item=>item.id===category.id?{...item,visible:e.target.checked}:item)})}/> 표시</label>}<div className="home-visual-group-actions"><button type="button" disabled={index===0} onClick={()=>sectionsStore.current.update(catalogKey,{catalogCategories:shift(all,category.id,-1)})}>앞으로</button><button type="button" disabled={index===all.length-1} onClick={()=>sectionsStore.current.update(catalogKey,{catalogCategories:shift(all,category.id,1)})}>뒤로</button><button type="button" onClick={()=>{if(window.confirm(isDigitalPage?'이 카테고리를 삭제할까요? 콘텐츠는 유지됩니다.':'이 분야를 목록에서 삭제할까요? 프로그램은 유지됩니다.'))sectionsStore.current.update(catalogKey,{catalogCategories:all.filter(item=>item.id!==category.id)});}}>삭제</button></div></div>)}
            <button type="button" onClick={()=>{const all=(sections[catalogKey]?.catalogCategories) ?? [...new Set(programs.map(item=>item.category ?? defaultHomePrograms.find(original=>original.id===item.id)?.category).filter(Boolean))].map(name=>({id:name,name,aliases:[]}));sectionsStore.current.update(catalogKey,{catalogCategories:[...all,{id:crypto.randomUUID(),name:'새 분야',aliases:[]}]});}}>분야 추가</button>
          </details>}
          {isCatalogPage && isCreativePage && (sections[catalogKey]?.catalogCategories || categoryDefaults).some(item=>item.visible===false) && <details><summary>숨긴 카테고리</summary><div className="home-visual-group-actions">{(sections[catalogKey]?.catalogCategories || categoryDefaults).filter(item=>item.visible===false).map(item=><button type="button" key={item.id} onClick={()=>updateDigitalCategory(item.id,{visible:true})}>{item.name} 다시 표시</button>)}</div></details>}
          {isCatalogPage && <label>{isGalleryPage?'관리할 작품':isDigitalPage?'관리할 콘텐츠':'관리할 프로그램'} <select aria-label={isGalleryPage?'관리할 작품':isDigitalPage?'관리할 콘텐츠':'관리할 프로그램'} value={managedProgram?.id || ''} onChange={e=>{const id=e.target.value;setManagedId(id);if(isDetailPage){flushPendingText();setSelected(null);setEditorPage(catalogPath+'/'+encodeURIComponent(id));}}}>{programs.map(item=><option key={item.id} value={item.id}>{plainText(item.name)}{item.visible===false?' (숨김)':''}</option>)}</select></label>}
          {isCatalogPage && <div className="home-visual-group-actions"><button type="button" onClick={()=>{const id=programStore.current.add();setManagedId(id);setEditorPage(catalogPath+'/'+encodeURIComponent(id));}}>추가</button><button type="button" disabled={!managedProgram} onClick={()=>{const id=programStore.current.add(managedProgram.id);setManagedId(id);setEditorPage(catalogPath+'/'+encodeURIComponent(id));}}>복제</button><button type="button" disabled={!managedProgram} onClick={()=>managedProgram && programStore.current.update(managedProgram.id,{visible:managedProgram.visible===false})}>{managedProgram?.visible===false?'다시 표시':'숨기기'}</button><button type="button" disabled={!managedProgram} onClick={()=>{if(managedProgram && window.confirm(isGalleryPage?'이 작품을 로컬 초안에서 삭제할까요? 이미지 원본과 공개 데이터는 삭제되지 않습니다.':'이 프로그램을 로컬 초안에서 삭제할까요? 이미지 원본과 공개 데이터는 삭제되지 않습니다.')){programStore.current.remove(managedProgram.id);setManagedId('');setEditorPage(catalogPath);}}}>삭제</button></div>}
          {isCatalogPage && <div className="home-visual-group-actions">{[-1,1].map(direction=><button type="button" key={direction} disabled={!managedProgram || !programs[programs.findIndex(item=>item.id===managedProgram.id)+direction]} onClick={()=>{const target=programs[programs.findIndex(item=>item.id===managedProgram.id)+direction];if(target)programStore.current.move(managedProgram.id,target.id,direction>0);}}>{direction<0?'앞으로':'뒤로'}</button>)}</div>}
          {managedProgram && <>
            {isCatalogPage && !isCreativePage && <label>카테고리<input value={plainText(managedProgram.category ?? defaultHomePrograms.find(item=>item.id===managedProgram.id)?.category ?? '')} onChange={e=>programStore.current.update(managedProgram.id,{category:e.target.value})}/></label>}
            {isCatalogPage && !isCreativePage && <label>이용 상태<select value={managedProgram.status || ''} onChange={e=>programStore.current.update(managedProgram.id,{status:e.target.value || null})}><option value="">확인 중</option><option value="development">개발 중</option><option value="beta">베타 테스트</option><option value="upcoming">출시 예정</option><option value="released">정식 출시</option></select></label>}
            {isDetailPage && !isCreativePage && <details><summary>상세 페이지 내용</summary>{[['overview','프로그램 소개'],['features','주요 기능'],['audience','추천 이용 대상'],['usage','사용 방법'],['pricing','이용 요금 및 라이선스'],['requirements','설치 환경'],['faq','FAQ']].map(([key,label])=><label key={key}>{label}<textarea rows="3" value={plainText(managedProgram.detail?.[key])} onChange={e=>updateLegacyDetail(managedProgram.id,key,e.target.value)}/></label>)}{[['videoUrl','소개 영상 주소'],['trialUrl','무료 체험 주소'],['purchaseUrl','구매 주소'],['downloadUrl','다운로드 주소']].map(([key,label])=><label key={key}>{label}<input type="url" placeholder="https://" value={managedProgram.detail?.[key] || ''} onChange={e=>programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,[key]:e.target.value}})}/></label>)}<small>미입력 또는 올바르지 않은 주소는 표시되지 않습니다.</small></details>}
            {isCatalogPage && isGalleryPage && <label>카테고리<select value={managedProgram.category || ''} onChange={e=>programStore.current.update(managedProgram.id,{category:e.target.value})}><option value="">선택 안 함</option>{(sections.gallery?.catalogCategories || defaultGalleryCategories).map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>}
            {isDetailPage && isGalleryPage && !isAboutPage && <details><summary>작품 기본 표시</summary><button type="button" onClick={()=>galleryBatchPicker.current?.click()}>이미지·영상·음악 파일 추가</button><small>여러 파일 선택 또는 본문에 끌어 놓기 · 파일당 최대 50MB</small><label><input type="checkbox" checked={managedProgram.detail?.showHero!==false} onChange={e=>programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,showHero:e.target.checked}})}/> 대표 이미지 표시</label><label><input type="checkbox" checked={!!managedProgram.detail?.showDate} onChange={e=>programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,showDate:e.target.checked}})}/> 작성일 표시</label><label>작성일 <input type="date" value={managedProgram.detail?.date || ''} onChange={e=>programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,date:e.target.value}})}/></label><details><summary>숨긴 본문 항목</summary>{detailSections(managedProgram).flatMap(section=>(section.elements || []).filter(element=>element.visible===false).map(element=><button key={element.id} type="button" onClick={()=>updateDetailElement(managedProgram.id,section.id,element.id,{visible:true})}>{({text:'본문',heading:'소제목',image:'이미지',video:'영상',audio:'음악',button:'링크',divider:'구분선'})[element.type] || '항목'} 다시 표시</button>))}</details></details>}
            {isDetailPage && isGalleryPage && !isAboutPage && <details><summary>작품 영상·음악·링크</summary>{[['videoUrl','영상 주소'],['audioUrl','음악 주소'],['externalUrl','외부 작품 주소']].map(([key,label])=><label key={key}>{label}<input value={plainText(managedProgram.detail?.[key])} onChange={e=>programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,[key]:e.target.value}})}/></label>)}</details>}
            {isAboutPage && <details><summary>숨긴 본문 항목</summary>{detailSections(managedProgram).flatMap(section=>(section.elements || []).filter(element=>element.visible===false).map(element=><button key={element.id} type="button" onClick={()=>updateDetailElement(managedProgram.id,section.id,element.id,{visible:true})}>항목 다시 표시</button>))}</details>}
            {isCatalogPage && isDigitalPage && <><label>카테고리<select value={managedProgram.category || ''} onChange={e=>programStore.current.update(managedProgram.id,{category:e.target.value})}><option value="">선택 안 함</option>{(sections.digital?.catalogCategories || defaultDigitalCategories).map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>무료·유료<select value={managedProgram.priceType || ''} onChange={e=>programStore.current.update(managedProgram.id,{priceType:e.target.value})}><option value="">미정</option><option value="free">무료</option><option value="paid">유료</option></select></label><label>가격(원)<input type="number" min="0" value={managedProgram.price ?? ''} onChange={e=>programStore.current.update(managedProgram.id,{price:e.target.value===''?null:Number(e.target.value)})}/></label></>}
            {isDetailPage && isDigitalPage && <details><summary>콘텐츠 이용 정보</summary>{[['fileFormats','제공 파일 형식'],['pricing','가격 및 이용 안내'],['videoUrl','영상 미리보기 주소'],['purchaseUrl','구매 주소'],['downloadUrl','다운로드 주소']].map(([key,label])=><label key={key}>{label}<input value={plainText(managedProgram.detail?.[key])} onChange={e=>programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,[key]:e.target.value}})}/></label>)}</details>}
            {isDetailPage && isGalleryPage && <details><summary>기존 구성 영역 관리</summary><button type="button" onClick={()=>updateDetails(managedProgram.id,items=>[...items,{id:crypto.randomUUID(),title:'새 영역',visible:true,hideWhenEmpty:false,elements:[]}])}>영역 추가</button>{detailSections(managedProgram).map((section,index,all)=><details key={section.id}><summary>{section.title || '본문 영역'}{section.visible===false?' (숨김)':''}</summary><label>영역 제목<input value={section.title || ''} onChange={e=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,title:e.target.value}:item))}/></label><label><input type="checkbox" checked={section.visible!==false} onChange={e=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,visible:e.target.checked}:item))}/> 영역 표시</label><label><input type="checkbox" checked={!!section.hideWhenEmpty} onChange={e=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,hideWhenEmpty:e.target.checked}:item))}/> 내용이 없으면 숨기기</label><div className="home-visual-group-actions"><button type="button" disabled={index===0} onClick={()=>updateDetails(managedProgram.id,items=>shift(items,section.id,-1))}>앞으로</button><button type="button" disabled={index===all.length-1} onClick={()=>updateDetails(managedProgram.id,items=>shift(items,section.id,1))}>뒤로</button><button type="button" onClick={()=>updateDetails(managedProgram.id,items=>{const copy=structuredClone(section);copy.id=crypto.randomUUID();copy.elements=(copy.elements || []).map(element=>({...element,id:crypto.randomUUID()}));return [...items.slice(0,index+1),copy,...items.slice(index+1)];})}>영역 복제</button><button type="button" onClick={()=>{if(window.confirm('이 영역을 로컬 초안에서 삭제할까요?'))updateDetails(managedProgram.id,items=>items.filter(item=>item.id!==section.id));}}>영역 삭제</button></div><details><summary>영역 디자인</summary><label>배경색<input type="color" defaultValue="#ffffff" onChange={e=>setProgramStyle(managedProgram.id,'detail:'+section.id+':section',{'background-color':e.target.value})}/></label><label>테두리 색<input type="color" defaultValue="#d8c9e6" onChange={e=>setProgramStyle(managedProgram.id,'detail:'+section.id+':section',{'border-color':e.target.value,'border-style':'solid','border-width':'1px'})}/></label><label>여백(px)<input type="number" min="0" max="100" onChange={e=>{const value=Number(e.target.value);if(value>=0&&value<=100)setProgramStyle(managedProgram.id,'detail:'+section.id+':section',{padding:value+'px'});}}/></label></details></details>)}</details>}
            {isDetailPage && !isGalleryPage && <details open><summary>상세 페이지 구성 편집</summary>
              <p>{isGalleryPage?'구성 영역과 항목은 이 작품에만 적용됩니다.':isDigitalPage?'구성 영역과 항목은 이 콘텐츠에만 적용됩니다.':'구성 영역과 항목은 이 프로그램에만 적용됩니다.'}</p>
              <button type="button" onClick={()=>updateDetails(managedProgram.id,items=>[...items,{id:crypto.randomUUID(),title:'새 영역',visible:true,hideWhenEmpty:false,elements:[]}])}>영역 추가</button>
              {detailSections(managedProgram).map((section,index)=><details key={section.id} className="program-detail-editor"><summary>{section.title || '제목 없음'}{section.visible===false?' (숨김)':''}</summary>
                <label>영역 제목<input value={section.title || ''} onChange={e=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,title:e.target.value}:item))}/></label>
                <label><input type="checkbox" checked={section.visible!==false} onChange={e=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,visible:e.target.checked}:item))}/> 영역 표시</label>
                <label><input type="checkbox" checked={!!section.hideWhenEmpty} onChange={e=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,hideWhenEmpty:e.target.checked}:item))}/> 내용이 없으면 숨기기</label>
                <details><summary>영역 디자인</summary><small>선택한 스타일 적용 범위에 반영됩니다.</small><label>배경색<input type="color" defaultValue="#ffffff" onChange={e=>setProgramStyle(managedProgram.id,'detail:'+section.id+':section',{'background-color':e.target.value})}/></label><label>테두리 색<input type="color" defaultValue="#d8c9e6" onChange={e=>setProgramStyle(managedProgram.id,'detail:'+section.id+':section',{'border-color':e.target.value,'border-style':'solid','border-width':'1px'})}/></label><label>여백(px)<input type="number" min="0" max="100" onChange={e=>{const value=Number(e.target.value);if(value>=0&&value<=100)setProgramStyle(managedProgram.id,'detail:'+section.id+':section',{padding:value+'px'});}}/></label></details>
                <div className="home-visual-group-actions"><button type="button" disabled={index===0} onClick={()=>updateDetails(managedProgram.id,items=>shift(items,section.id,-1))}>앞으로</button><button type="button" disabled={index===detailSections(managedProgram).length-1} onClick={()=>updateDetails(managedProgram.id,items=>shift(items,section.id,1))}>뒤로</button><button type="button" onClick={()=>updateDetails(managedProgram.id,items=>{const copy=structuredClone(section);copy.id=crypto.randomUUID();copy.elements=copy.elements.map(element=>({...element,id:crypto.randomUUID()}));return [...items.slice(0,index+1),copy,...items.slice(index+1)];})}>영역 복제</button><button type="button" onClick={()=>{if(window.confirm('이 영역을 로컬 초안에서 삭제할까요?'))updateDetails(managedProgram.id,items=>items.filter(item=>item.id!==section.id));}}>영역 삭제</button></div>
                {(section.elements || []).map((element,elementIndex)=><div key={element.id} className="program-detail-element"><strong>{({text:'텍스트',image:'이미지',video:'영상',button:'버튼',divider:'구분선'})[element.type]}</strong>
                  {element.type!=='divider'&&element.type!=='image'&&<label>문구<textarea rows="2" value={plainText(element.text)} onChange={e=>updateDetailElement(managedProgram.id,section.id,element.id,{text:e.target.value})}/></label>}
                  {['image','video','button'].includes(element.type)&&<label>주소<input value={element.url || ''} onChange={e=>updateDetailElement(managedProgram.id,section.id,element.id,{url:e.target.value})}/></label>}
                  {element.type==='image'&&<label>이미지 너비 (%)<input type="number" min="20" max="100" onChange={e=>{const value=Number(e.target.value);if(value>=20&&value<=100)setProgramStyle(managedProgram.id,'detail:'+section.id+':'+element.id+':image',{width:value+'%'});}}/></label>}
                  {element.type==='image'&&<button type="button" onClick={()=>{managedImageId.current={programId:managedProgram.id,sectionId:section.id,elementId:element.id};backgroundPending.current=false;picker.current?.click();}}>이미지 선택</button>}
                  <div className="home-visual-group-actions"><button type="button" disabled={elementIndex===0} onClick={()=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,elements:shift(item.elements,element.id,-1)}:item))}>항목 앞으로</button><button type="button" disabled={elementIndex===section.elements.length-1} onClick={()=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,elements:shift(item.elements,element.id,1)}:item))}>항목 뒤로</button><button type="button" onClick={()=>{if(window.confirm('이 항목을 로컬 초안에서 삭제할까요?'))updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,elements:item.elements.filter(entry=>entry.id!==element.id)}:item));}}>항목 삭제</button></div>
                </div>)}
                <div className="home-visual-group-actions">{[['text','텍스트'],['image','이미지'],['video','영상'],['button','버튼'],['divider','구분선']].map(([type,label])=><button key={type} type="button" onClick={()=>updateDetails(managedProgram.id,items=>items.map(item=>item.id===section.id?{...item,elements:[...(item.elements || []),{id:crypto.randomUUID(),type,text:'',url:''}]}:item))}>{label} 추가</button>)}</div>
              </details>)}
            </details>}
            {isCatalogPage && <details><summary>기기별 목록 디자인</summary><small>위 스타일 적용 범위에서 기기를 선택하세요.</small><label>목록 열 수<select key={'columns-'+styleScope} defaultValue="" onChange={e=>{const section=sectionsStore.current.getSnapshot()[catalogKey];sectionsStore.current.update(catalogKey,scopedFlatPatch(section,{gridTemplateColumns:e.target.value?'repeat('+e.target.value+', minmax(0, 1fr))':''},'catalogGridStyle','deviceCatalogGridStyles'));}}><option value="">기본 반응형</option><option value="1">1열</option><option value="2">2열</option><option value="3">3열</option><option value="4">4열</option></select></label><label>이미지 크기 (%)<input type="number" min="50" max="150" placeholder="100" onChange={e=>{const value=Number(e.target.value);if(value>=50&&value<=150)setProgramStyle(managedProgram.id,'image',{scale:String(value/100)});}}/></label><label>제목 크기 (px)<input type="number" min="18" max="80" onChange={e=>{const value=Number(e.target.value);if(value>=18&&value<=80)setProgramStyle(managedProgram.id,'name',{'font-size':value+'px'});}}/></label><label>카드 안쪽 여백 (px)<input type="number" min="0" max="80" onChange={e=>{const item=programStore.current.getSnapshot().find(x=>x.id===managedProgram.id),value=Number(e.target.value);if(item&&value>=0&&value<=80)programStore.current.update(item.id,scopedFlatPatch(item,{padding:value+'px'},'cardStyle','deviceCardStyles'));}}/></label></details>}
          </>}
        </div>
      </div>}
      {isHomePage && <details className="home-visual-control-group home-visual-disclosure">
        <summary>▧ 배경 설정</summary>
        <div className="home-visual-group-actions">
        <button type="button" onClick={() => { managedImageId.current = null; backgroundPending.current = true; picker.current?.click(); }}>배경 이미지 교체</button>
        <button type="button" onClick={() => heroStore.current.update({backgroundImage:null})}>배경 이미지 초기화</button>
        </div>
      </details>}
      {isHomePage && <details className="home-visual-control-group home-visual-disclosure">
        <summary>↔ 간격 설정</summary>
        <div className="home-visual-group-actions">
        <label>가로 간격(px) <input type="number" min="0" max="80" value={gapX} placeholder="기본" onChange={e => { const value=e.target.value; setGapX(value); if (value === '' || (+value >= 0 && +value <= 80)) setGridGap('columnGap',value); }} /></label>
        <label>세로 간격(px) <input type="number" min="0" max="80" value={gapY} placeholder="기본" onChange={e => { const value=e.target.value; setGapY(value); if (value === '' || (+value >= 0 && +value <= 80)) setGridGap('rowGap',value); }} /></label>
        <button type="button" onClick={() => { setGapX(''); setGapY(''); setGridGap('columnGap','');setGridGap('rowGap',''); }}>간격 기본값</button>
        </div>
      </details>}
    </div>
    </aside>
    <div className="home-visual-workspace-main">
    {cards.some(item => item.visible === false) && <div className="home-visual-toolbar"><span>숨겨진 카드:</span>{cards.filter(item => item.visible === false).map(item => <button key={item.id} type="button" onClick={() => (item.kind === 'category' ? categoryStore.current : programStore.current).update(item.id,{visible:true})}>{Array.isArray(item.title || item.name) ? (item.title || item.name).map(run=>run.text || '').join('') : (item.title || item.name)} 다시 표시</button>)}</div>}
    {(brand.visible === false || Object.values(sections).some(item=>item.visible === false)) && <div className="home-visual-toolbar"><span>숨겨진 영역:</span>{Object.entries(sections).filter(([,item])=>item.visible === false).map(([id,item])=><button key={id} type="button" onClick={()=>sectionsStore.current.update(id,{visible:true})}>{Array.isArray(item.title)?item.title.map(run=>run.text || '').join(''):item.title} 다시 표시</button>)}{brand.visible === false && <button type="button" onClick={()=>brandStore.current.update({visible:true})}>브랜드 소개 다시 표시</button>}</div>}
    <p>{mode === 'edit' ? '임시 저장은 이 브라우저에서만 유지됩니다. 공개·버전 복원은 아직 연결되지 않았습니다.' : '미리보기에서 링크는 방문자 화면처럼 작동합니다.'} 미리보기 배율: {Math.round(frameScale*100)}%{fontSize ? ` · 선택 글자 CSS 크기: ${fontSize}px` : ''}</p>
    {testFrame && <output hidden data-testid="editor-draft-snapshot">{JSON.stringify({hero,categories,programs,digitalItems,galleryItems,brand,shared,sections})}</output>}
    <input ref={picker} type="file" accept="image/*" hidden onChange={replaceImage} />
    <input ref={galleryBatchPicker} type="file" accept="image/*,video/mp4,video/webm,video/ogg,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/webm" multiple hidden onChange={event=>{const target=galleryBatchTarget.current;addGalleryFiles(Array.from(event.target.files || []),target?.sectionId,target?.beforeId);galleryBatchTarget.current=null;event.target.value='';}} />
    <input ref={galleryMediaPicker} type="file" accept="video/mp4,video/webm,video/ogg,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/webm" hidden onChange={replaceGalleryMedia} />
    <div ref={preview} className="home-visual-preview" onDoubleClickCapture={imageDoubleClick} onClickCapture={select} onCompositionStartCapture={() => {composing.current=true;}} onCompositionEndCapture={() => {composing.current=false;scheduleDraft.current();}} onInputCapture={event => { if (event.target.isContentEditable) { const target=describeText(event.target); if(target) pendingText.current={target,runs:readHeroText(event.target)}; onDirtyChange(true);scheduleDraft.current(); } }} onBlurCapture={finish} onKeyDownCapture={keyDown} onDragStartCapture={mode === 'edit' ? dragStart : undefined} onDragOverCapture={event => { if (mode === 'edit' && (dragged.current || (isGalleryPage && isDetailPage && Array.from(event.dataTransfer.types).includes('Files') && event.target.closest('.jt-detail-sections')))) event.preventDefault(); }} onDropCapture={mode === 'edit' ? drop : undefined} onDragEndCapture={() => { dragged.current = null; }}>
      <div className="home-visual-frame-stage" style={{width:sizes[viewport] * frameScale,height:frameHeight * frameScale}}>
        <iframe key={frameGeneration} ref={frame} title="홈페이지 반응형 미리보기" sandbox="allow-scripts allow-same-origin allow-popups" srcDoc={frameHtml} onLoad={e => { flushPendingText(); setFrameDocument(e.currentTarget.contentDocument); }} style={{display:'block',width:sizes[viewport],height:frameHeight,border:0,transform:`scale(${frameScale})`,transformOrigin:'top left'}} />
      </div>
      {frameDocument?.getElementById('preview-root') && createPortal(<StableJTWith key={revision} path={editorPage} onAccount={noAction} onAdmin={noAction} heroStore={heroStore.current} categoryStore={categoryStore.current} programStore={appProgramStore.current} digitalStore={digitalStore.current} galleryStore={galleryStore.current} aboutStore={aboutStore.current} onDigitalAdd={addDigitalContent} onDigitalCategoryAdd={addDigitalCategory} onGalleryAdd={addGalleryArtwork} onGalleryCategoryAdd={addGalleryCategory} brandStore={brandStore.current} sharedStore={sharedStore.current} sectionsStore={sectionsStore.current} editorMode={mode === 'edit'} designEditor={{scope:styleScope,panelTarget,frameDocument,activeId:activeDesignId,onSelect:id=>{setSelected(null);if(activeDesignId!==id)setStyleScope('common');setActiveDesignId(id);},onHistoryGroup:start=>{historyGroup.current=start?'gesture:'+crypto.randomUUID():null;},trackPendingFile,onReplaceFont:(fontId,replacement)=>{for(const store of [galleryStore.current,aboutStore.current]){const items=structuredClone(store.getSnapshot());for(const item of items)for(const section of item.detail?.sections || [])for(const element of section.elements || [])if(element.type==='design' && element.design){for(const object of element.design.objects || [])if(object.fontFamily===fontId)object.fontFamily=replacement;for(const device of Object.values(element.design.deviceOverrides || {}))for(const object of Object.values(device.objects || {}))if(object.fontFamily===fontId)object.fontFamily=replacement;}store.restore(items);}},registerFile:file=>{const url=URL.createObjectURL(file);urls.current.push(url);imageFiles.current.set(url,file);return url;}}} />, frameDocument.getElementById('preview-root'))}
    </div>
    </div>
    </div>
    {active && mode==='edit' && ['image','mediaSize'].includes(selected?.kind) && imageBox?.visible && frameDocument?.body && createPortal(<div className="home-image-selection" data-image-handles="true" style={{left:imageBox.left,top:imageBox.top,width:imageBox.width,height:imageBox.height}} aria-label="선택한 이미지">
      {selected.kind==='mediaSize' && <span className="home-media-move" data-media-move title="영상 위치 이동">이동</span>}
      {['nw','n','ne','e','se','s','sw','w'].map(direction=><span key={direction} className={'home-image-handle handle-'+direction} data-image-resize={direction} title="이미지 크기 조절"/>)}
    </div>,frameDocument.body)}
    {active && mode === 'edit' && selected && navigationTarget && navigationPosition.visible && frameDocument?.body && createPortal(<div className="home-editor-link-actions" data-editor-nav-actions="true" style={{top:navigationPosition.top,left:navigationPosition.left}} onPointerDown={event=>event.preventDefault()}>
      <button type="button" title="선택한 요소 편집" aria-label="선택한 요소 편집" onClick={event=>{event.preventDefault();event.stopPropagation();setPanelOpen(true);if(anchor?.isContentEditable)anchor.focus();}}>✎</button>
      <button type="button" title="이 페이지 편집" aria-label="이 페이지 편집" onClick={event=>{event.preventDefault();event.stopPropagation();navigateInEditor();}}>↗</button>
    </div>,frameDocument.body)}
    {active && mode === 'edit' && selected && panelTarget && createPortal(<div ref={floating} onFocusCapture={e=>identifyStyleControl(e.target)} onChangeCapture={e=>{historyGroup.current=e.target.type==='range' ? `${selection?.selector}:${e.target.closest('label')?.textContent?.replace(/\d+%/g,'')}` : null;identifyStyleControl(e.target);onDirtyChange(true);}} className="home-visual-floating home-visual-panel-tools" role="toolbar" aria-label="선택한 요소 편집 도구">
      {['galleryVideo','galleryAudio'].includes(selected.kind) && <><strong>{selected.kind==='galleryVideo'?'작품 영상':'작품 음악'}</strong><label>외부 주소 <input type="url" value={linkValue} onChange={e=>setLinkValue(e.target.value)} placeholder="https://" /></label><button type="button" onClick={()=>{const sectionId=anchor.closest('[data-detail-section-id]')?.dataset.detailSectionId,elementId=anchor.closest('[data-detail-element-id]')?.dataset.detailElementId;if(!managedProgram)return;if(elementId)updateDetailElement(managedProgram.id,sectionId,elementId,{url:linkValue});else programStore.current.update(managedProgram.id,{detail:{...managedProgram.detail,videoUrl:linkValue}});}}>주소 적용</button><button type="button" onClick={()=>{galleryMediaTarget.current={programId:managedProgram.id,sectionId:anchor.closest('[data-detail-section-id]')?.dataset.detailSectionId,elementId:anchor.closest('[data-detail-element-id]')?.dataset.detailElementId,kind:selected.kind==='galleryVideo'?'video':'audio'};galleryMediaPicker.current?.click();}}>파일 선택</button><small>로컬 임시 저장: 파일당 최대 50MB</small>{selected.kind==='galleryVideo' && anchor.closest('[data-gallery-media-resize]') && <button type="button" onClick={()=>setSelected({kind:'mediaSize',element:anchor.closest('[data-gallery-media-resize]')})}>영상 위치·크기 조절</button>}</>}
      {selected.kind === 'mediaSize' && <><strong>영상 위치·크기</strong><small>영상 위의 이동 손잡이와 테두리 점을 끌어 조절하세요. 가로세로 비율은 유지됩니다.</small><label>너비 (%) <input key={selection?.selector+":"+viewport} type="number" min="5" max="100" defaultValue={Math.round(parseFloat(anchor.style.width)||100)} onChange={e=>{const value=Number(e.target.value);if(value>=5&&value<=100){setActiveStyleKeys(['width','max-width']);setSelectedImageStyle({width:value+'%','max-width':'100%'});}}}/></label><button type="button" onClick={()=>{const button=anchor.querySelector('[data-gallery-video-edit]');if(button)setSelected({kind:'galleryVideo',element:button});}}>영상 주소·파일 설정</button></>}
      {selected.kind === 'galleryBlock' && <><strong>본문 항목</strong><label>아래 간격(px) <input type="number" min="0" max="500" defaultValue={parseFloat(anchor.style.marginBottom)||0} onChange={e=>{const value=Math.max(0,Math.min(500,Number(e.target.value)||0));setProgramStyle(managedProgram.id,anchor.dataset.programStyle,{'margin-bottom':value+'px'});}} /></label><button type="button" onClick={()=>{const sectionId=anchor.dataset.gallerySection,id=anchor.dataset.galleryBlock,copyId=crypto.randomUUID(),item=programStore.current.getSnapshot().find(entry=>entry.id===managedProgram.id);if(!item)return;const prefix='detail:'+sectionId+':'+id+':',copyStyles=fields=>{const result={...fields};for(const [key,value] of Object.entries(fields || {}))if(key.startsWith(prefix))result['detail:'+sectionId+':'+copyId+':'+key.slice(prefix.length)]=structuredClone(value);return result;};const sections=detailSections(item).map(section=>section.id!==sectionId?section:{...section,elements:section.elements.flatMap(element=>element.id===id?[element,{...structuredClone(element),id:copyId}]:[element])});programStore.current.update(item.id,{detail:{...item.detail,sections},fieldStyles:copyStyles(item.fieldStyles),deviceFieldStyles:Object.fromEntries(Object.entries(item.deviceFieldStyles || {}).map(([device,styles])=>[device,copyStyles(styles)]))});}}>복제</button><button type="button" onClick={()=>{updateDetailElement(managedProgram.id,anchor.dataset.gallerySection,anchor.dataset.galleryBlock,{visible:false});setSelected(null);}}>숨기기</button><button type="button" onClick={()=>{if(window.confirm('이 항목을 로컬 초안에서 삭제할까요?')){const sectionId=anchor.dataset.gallerySection,id=anchor.dataset.galleryBlock;updateDetails(managedProgram.id,sections=>sections.map(section=>section.id===sectionId?{...section,elements:section.elements.filter(element=>element.id!==id)}:section));setSelected(null);}}}>삭제</button><small>항목을 드래그해 순서를 변경할 수 있습니다.</small></>}
      {selected.kind === 'digitalCategory' && <>
        <strong>카테고리 버튼</strong><small>이름과 디자인을 수정하고 버튼을 드래그해 순서를 바꾸세요.</small>
        <label>이름 <input value={(sections[catalogKey]?.catalogCategories || categoryDefaults).find(item=>item.id===anchor.dataset.digitalCategoryId)?.name || ''} onChange={e=>{flushPendingText();updateDigitalCategory(anchor.dataset.digitalCategoryId,{name:e.target.value});}} /></label>
        <label>글꼴 <select defaultValue="" onChange={e=>{setActiveStyleKeys(['fontFamily']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{fontFamily:e.target.value});}}><option value="">기본</option><option value="Pretendard, sans-serif">프리텐다드</option><option value="'Noto Serif KR', serif">Noto Serif KR</option><option value="'Nanum Gothic', sans-serif">나눔고딕</option></select></label>
        <label>글자 크기 <input type="number" min="16" max="80" defaultValue="18" onChange={e=>{setActiveStyleKeys(['fontSize']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{fontSize:`${Math.max(16,Math.min(80,Number(e.target.value)))}px`});}} /></label>
        <label>글자 굵기 <select defaultValue="" onChange={e=>{setActiveStyleKeys(['fontWeight']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{fontWeight:e.target.value});}}><option value="">기본</option><option value="500">500</option><option value="600">600</option><option value="700">700</option><option value="800">800</option></select></label>
        <label>버튼 배경 <input type="color" defaultValue="#ffffff" onChange={e=>{setActiveStyleKeys(['backgroundColor']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{backgroundColor:e.target.value});}} /></label>
        <label>버튼 글자색 <input type="color" defaultValue="#41235c" onChange={e=>{setActiveStyleKeys(['color']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{color:e.target.value});}} /></label>
        <label>테두리 색상 <input type="color" defaultValue="#bca7d5" onChange={e=>{setActiveStyleKeys(['borderColor']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{borderColor:e.target.value});}} /></label>
        <label>테두리 두께 <input type="number" min="0" max="8" defaultValue="1" onChange={e=>{setActiveStyleKeys(['borderWidth']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{borderWidth:`${Math.max(0,Math.min(8,Number(e.target.value)))}px`});}} /></label>
        <label>둥글기 <input type="number" min="0" max="60" defaultValue="24" onChange={e=>{setActiveStyleKeys(['borderRadius']);setDigitalCategoryStyle(anchor.dataset.digitalCategoryId,{borderRadius:`${Math.max(0,Math.min(60,Number(e.target.value)))}px`});}} /></label>
        <button type="button" onClick={()=>{updateDigitalCategory(anchor.dataset.digitalCategoryId,{visible:false});setSelected(null);}}>카테고리 숨기기</button>
        <button type="button" onClick={()=>{if(window.confirm(isGalleryPage?'이 카테고리를 삭제할까요? 연결된 작품은 삭제되지 않습니다.':'이 카테고리를 삭제할까요? 연결된 콘텐츠는 삭제되지 않습니다.')){const list=sectionsStore.current.getSnapshot()[catalogKey]?.catalogCategories || categoryDefaults;sectionsStore.current.update(catalogKey,{catalogCategories:list.filter(item=>item.id!==anchor.dataset.digitalCategoryId)});setSelected(null);}}}>카테고리 삭제</button>

      </>}
      {selected.kind === 'text' && <>
        <strong>문구</strong>
        <label>글꼴 <select defaultValue="" onChange={e => format('fontFamily', e.target.value)}><option value="">기존 글꼴</option><option value="Pretendard, sans-serif">프리텐다드</option><option value="'Noto Serif KR', serif">Noto Serif KR</option><option value="'Nanum Gothic', sans-serif">나눔고딕</option></select></label>
        <label>크기 <input type="number" min="12" max="120" value={fontSize} onChange={e => { setFontSize(e.target.value); if (+e.target.value >= 12 && +e.target.value <= 120) format('fontSize', `${e.target.value}px`); }} /></label>
        <label>굵기 <select defaultValue="" onChange={e => format('fontWeight', e.target.value)}><option value="">기존</option><option value="400">보통</option><option value="600">약간 굵게</option><option value="700">굵게</option><option value="800">더 굵게</option></select></label>
        <label>색상 <input type="color" value={color} onChange={e => { setColor(e.target.value); format('color', e.target.value); }} /></label>
        <label>정렬 <select defaultValue="" onChange={e => format('textAlign', e.target.value)}><option value="">기존</option><option value="left">왼쪽</option><option value="center">가운데</option><option value="right">오른쪽</option></select></label>
        <span>줄바꿈: Enter</span>
        {anchor.closest('a') && <button type="button" onClick={() => { const link=anchor.closest('a'); commitText(anchor); setLinkValue(link.getAttribute('href') || ''); setLinkText(linkLabelText(link)); setSelected({kind:'link',element:link,linkOnly:link!==anchor}); }}>링크 설정</button>}
      </>}
      {selected.kind === 'image' && <><strong>이미지</strong><button type="button" onClick={() => { managedImageId.current = null; backgroundPending.current = false; picker.current?.click(); }}>교체</button>
        <label>크기 <input type="range" min={anchor.closest("[data-gallery-block]") ? 5 : 50} max={anchor.closest("[data-gallery-block]") ? 100 : anchor.matches('.jt-hero-feature-image') ? 120 : 150} value={Math.min(imageSize, anchor.closest("[data-gallery-block]") ? 100 : anchor.matches('.jt-hero-feature-image') ? 120 : 150)} onChange={e => { const value = Number(e.target.value); setImageSize(value); const scale=value/100; const programId=anchor.closest('[data-program-id]')?.dataset.programId; if(anchor.closest('[data-gallery-block]')) { setProgramStyle(programId,anchor.dataset.programStyle,{width:Math.min(100,value)+'%','max-width':'100%',height:'auto',scale:'1','clip-path':'none'}); } else if (anchor.matches('.jt-hero-feature-image')) { setHeroStyles('image',{'--editor-image-scale':String(scale),width:`${Math.min(100,value * 0.88).toFixed(2)}%`,'max-width':'100%',scale:'1','clip-path':'none'}); } else { const inset=value>100 ? `${((1-1/scale)*50).toFixed(4)}%` : '0%'; const patch={scale:String(scale),'clip-path':value>100?`inset(${inset})`:'none'}; if(programId) setProgramStyle(programId,anchor.dataset.programStyle || 'image',patch); else setCategoryImageStyle(anchor,patch); } }} /> {Math.min(imageSize, anchor.closest('[data-gallery-block]') ? 100 : anchor.matches('.jt-hero-feature-image') ? 120 : 150)}%</label><small>{anchor.closest('[data-gallery-block]') ? '5~100%. 본문 영역의 너비를 기준으로 비율을 유지합니다.' : anchor.matches('.jt-hero-feature-image') ? '50~120%. 잘림 없이 이미지 영역에 맞추며 100%는 기존 크기입니다.' : '50~150%. 100%는 기존 크기이며, 확대 시 영역 밖은 잘립니다.'}</small>
        <label>정렬 <select key={'align:'+selection?.selector+':'+styleScope} defaultValue="" onChange={e=>{const image=anchor.getBoundingClientRect(),parent=anchor.parentElement?.getBoundingClientRect(),currentX=parseFloat(anchor.style.getPropertyValue('--jt-image-x'))||0;if(!parent)return;const x=imageAlignmentOffset({alignment:e.target.value,imageLeft:image.left,imageWidth:image.width,parentLeft:parent.left,parentWidth:parent.width,currentX});if(x===null)return;e.target.value='';setActiveStyleKeys(['--jt-image-x']);setSelectedImageStyle({'--jt-image-x':x+'px',translate:'var(--jt-image-x, 0px) var(--jt-image-y, 0px)'});}}><option value="" disabled>선택</option><option value="left">왼쪽</option><option value="center">가운데</option><option value="right">오른쪽</option></select></label>
        <label>가로 위치(px) <input key={'x:'+selection?.selector+':'+styleScope} type="number" min="-100" max="100" defaultValue={parseInt(anchor.style.getPropertyValue('--jt-image-x')) || 0} onChange={e=>{const n=Number(e.target.value);if(n>=-100&&n<=100){setActiveStyleKeys(['--jt-image-x']);setSelectedImageStyle({'--jt-image-x':n+'px',translate:'var(--jt-image-x, 0px) var(--jt-image-y, 0px)'});}}}/></label>
        <label>세로 위치(px) <input key={'y:'+selection?.selector+':'+styleScope} type="number" min="-100" max="100" defaultValue={parseInt(anchor.style.getPropertyValue('--jt-image-y')) || 0} onChange={e=>{const n=Number(e.target.value);if(n>=-100&&n<=100){setActiveStyleKeys(['--jt-image-y']);setSelectedImageStyle({'--jt-image-y':n+'px',translate:'var(--jt-image-x, 0px) var(--jt-image-y, 0px)'});}}}/></label>
        <button type="button" onClick={() => { setActiveStyleKeys(['visibility']); const value = anchor.style.visibility === 'hidden' ? 'visible' : 'hidden'; const programId=anchor.closest('[data-program-id]')?.dataset.programId; if (anchor.matches('.jt-hero-feature-image')) setHeroStyle('image','visibility',value); else if(programId) setProgramStyle(programId,anchor.dataset.programStyle || 'image',{visibility:value}); else setCategoryImageStyle(anchor,{visibility:value}); }}>표시/숨김</button>
        <button type="button" onClick={() => { const original = originals.current.get(elementSelector(anchor)); if (original) { if (anchor.matches('.jt-hero-feature-image')) { const hero=heroStore.current.getSnapshot(); heroStore.current.update({image:{...hero.image,src:original.src},...clearStyleField(hero,'styles','deviceStyles','image')}); } else if(anchor.closest('[data-category-id]')) { const id=anchor.closest('[data-category-id]').dataset.categoryId; const item=categoryStore.current.getSnapshot().find(entry=>entry.id===id); categoryStore.current.update(id,{image:original.src,...clearStyleField(item,'fieldStyles','deviceFieldStyles','image')}); } else if(anchor.dataset.detailElementId && anchor.closest('[data-detail-section-id]')) { const programId=anchor.closest('[data-program-id]').dataset.programId, sectionId=anchor.closest('[data-detail-section-id]').dataset.detailSectionId; updateDetailElement(programId,sectionId,anchor.dataset.detailElementId,{url:original.src || ''}); } else if(anchor.closest('[data-program-id]')) { const wrapper=anchor.closest('.jt-featured-icon'); const id=anchor.closest('[data-program-id]').dataset.programId; const item=programStore.current.getSnapshot().find(entry=>entry.id===id);programStore.current.update(id,{iconUrl:original.src,...clearStyleField(item,'fieldStyles','deviceFieldStyles','image')}); if(!original.src) setSelected({kind:'placeholder',element:wrapper}); }  setImageSize(100); } }}>이미지 원본 초기화</button></>}
      {selected.kind === 'placeholder' && <><strong>{isGalleryPage?'작품 이미지':isDigitalPage?'콘텐츠 이미지':'프로그램 이미지'}</strong><button type="button" onClick={() => { managedImageId.current = null; backgroundPending.current = false; picker.current?.click(); }}>이미지 선택</button></>}
      {selected.kind === 'link' && <><strong>버튼 및 링크</strong>{!selected.linkOnly && <label>문구 <input value={linkText} onChange={e => setLinkText(e.target.value)} /></label>}
        <label>내부 메뉴 <select value={pages.some(([path]) => path === linkValue) ? linkValue : ''} onChange={e => setLinkValue(e.target.value)}><option value="">선택하세요</option>{pages.map(([path, name]) => <option key={path} value={path}>{name}</option>)}</select></label>
        <label>주소 <input value={linkValue} onChange={e => setLinkValue(e.target.value)} placeholder="https:// 또는 내부 주소" /></label>
        <button type="button" onClick={() => setLinkValue('')}>링크 해제</button><button type="button" onClick={changeLink}>변경사항 적용</button>
        <button type="button" onClick={() => { const value = linkValue.trim(); if (!value || !validUrl(value)) { window.alert('테스트할 올바른 주소를 입력하세요.'); return; } window.open(value, '_blank', 'noopener,noreferrer'); }}>새 탭에서 연결 테스트</button></>}
      {selected.kind === 'link' && anchor.matches('.jt-primary,.jt-secondary,.jt-featured-link') && <><label>버튼 배경 <input type="color" defaultValue="#6a3b99" onChange={e=>{const id=anchor.closest('[data-program-id]')?.dataset.programId;if(id) setProgramStyle(id,anchor.dataset.programStyle || 'link',{'background-color':e.target.value});else if(anchor.dataset.brandStyle==='button') setBrandStyle('button',{'background-color':e.target.value});else if(anchor.dataset.heroButton) setHeroStyles('button-'+anchor.dataset.heroButton,{'background-color':e.target.value});}} /></label><label>버튼 글자색 <input type="color" defaultValue="#ffffff" onChange={e=>{const id=anchor.closest('[data-program-id]')?.dataset.programId;if(id) setProgramStyle(id,anchor.dataset.programStyle || 'link',{color:e.target.value});else if(anchor.dataset.brandStyle==='button') setBrandStyle('button',{color:e.target.value});else if(anchor.dataset.heroButton) setHeroStyles('button-'+anchor.dataset.heroButton,{color:e.target.value});}} /></label><label>버튼 둥글기 <input type="number" min="0" max="60" onChange={e=>{const value=`${Math.max(0,Math.min(60,Number(e.target.value)))}px`;const id=anchor.closest('[data-program-id]')?.dataset.programId;if(id) setProgramStyle(id,anchor.dataset.programStyle || 'link',{'border-radius':value});else if(anchor.dataset.brandStyle==='button') setBrandStyle('button',{'border-radius':value});else if(anchor.dataset.heroButton) setHeroStyles('button-'+anchor.dataset.heroButton,{'border-radius':value});}} /></label></>}
      {selected.kind === 'link' && anchor.closest('.jt-footer-links') && <><button type="button" onClick={() => footerMenu('add')}>메뉴 추가</button><button type="button" onClick={() => footerMenu('up')}>메뉴 앞으로</button><button type="button" onClick={() => footerMenu('down')}>메뉴 뒤로</button><button type="button" onClick={() => footerMenu('delete')}>메뉴 삭제</button></>}
      {selected.kind === 'section' && <><strong>영역 디자인</strong><label>배경색 <input type="color" defaultValue="#f6f1fb" onChange={e => setSectionBackground(anchor,e.target.value)} /></label>
        {anchor.matches('.jt-footer') && <><label>글자색 <input type="color" defaultValue="#333333" onChange={e => { if(anchor.dataset.sharedSection==='footer') setFooterTheme({textColor:e.target.value}); }} /></label><label>구분선 <input type="color" defaultValue="#c8addb" onChange={e => {if(anchor.dataset.sharedSection==='footer')setFooterTheme({lineColor:e.target.value});}} /></label></>}
        {!anchor.matches('.jt-footer') && <button type="button" onClick={() => {if(anchor.dataset.brandId) brandStore.current.update({visible:false});else if(anchor.dataset.sectionId) sectionsStore.current.update(anchor.dataset.sectionId,{visible:false});setSelected(null);}}>영역 숨기기</button>}
        <button type="button" onClick={() => {if(styleScope!=='common' && anchor.dataset.brandId){const item=brandStore.current.getSnapshot();brandStore.current.update({deviceSectionStyles:{...item.deviceSectionStyles,[styleScope]:{}}});}else if(styleScope!=='common' && anchor.dataset.sectionId){const item=sectionsStore.current.getSnapshot()[anchor.dataset.sectionId];sectionsStore.current.update(anchor.dataset.sectionId,{deviceSectionStyles:{...item.deviceSectionStyles,[styleScope]:{}}});}else if(styleScope!=='common' && anchor.dataset.sharedSection==='footer'){const item=sharedStore.current.getSnapshot().footer;sharedStore.current.updateSection('footer',{deviceSectionStyles:{...item.deviceSectionStyles,[styleScope]:{}},deviceTheme:{...item.deviceTheme,[styleScope]:{}}});}else if(anchor.dataset.brandId) brandStore.current.update({sectionStyle:{}});else if(anchor.dataset.sectionId)sectionsStore.current.update(anchor.dataset.sectionId,{sectionStyle:{}});else if(anchor.dataset.sharedSection==='footer')sharedStore.current.updateSection('footer',{sectionStyle:{},textColor:null,lineColor:null});}}>영역 기본 디자인</button></>}
      {card && <>{card.matches('a') && <button type="button" onClick={() => {setLinkValue(card.getAttribute('href') || '');setLinkText('');setSelected({kind:'link',element:card,linkOnly:true});}}>카드 링크 설정</button>}<button type="button" onClick={() => moveCard(-1)}>카드 앞으로</button><button type="button" onClick={() => moveCard(1)}>카드 뒤로</button><button type="button" onClick={() => setVisibility(card, false)}>카드 숨기기</button><button type="button" onClick={() => addCard(card.closest('.jt-explore-grid') ? '.jt-explore-grid' : '.jt-featured-grid', card)}>카드 복제</button><button type="button" onClick={deleteCard}>카드 삭제</button></>}
      {card && <><label><input type="checkbox" checked={applyAllCards} onChange={e=>setApplyAllCards(e.target.checked)} /> 같은 종류 전체</label><label>카드 배경 <input type="color" defaultValue="#ffffff" onChange={e=>styleCard('backgroundColor',e.target.value)} /></label><label>테두리 색상 <input type="color" defaultValue="#c8addb" onChange={e=>styleCard('borderColor',e.target.value)} /></label><label>테두리 두께 <input type="number" min="0" max="8" defaultValue="2" onChange={e=>styleCard('borderWidth',`${Math.max(0,Math.min(8,Number(e.target.value)))}px`)} /></label><label>둥글기 <input type="number" min="0" max="60" defaultValue="16" onChange={e=>styleCard('borderRadius',`${Math.max(0,Math.min(60,Number(e.target.value)))}px`)} /></label><label>그림자 <input type="range" min="0" max="40" defaultValue="0" onChange={e=>styleCard('boxShadow',Number(e.target.value)?`0 8px ${e.target.value}px rgba(70,35,100,.2)`:'none')} /></label><button type="button" onClick={resetCardStyle}>카드 기본 디자인</button></>}
      <button type="button" onClick={() => {if(selected.kind==='text') commitText(anchor);else if(selected.kind==='digitalCategory') commitText(anchor.querySelector('[data-digital-category-name]'));setSelected(null);}}>닫기</button>
    </div>, panelTarget)}
  </section>;
}
