import React, { useEffect, useRef, useState } from 'react';

export function parseYouTubeUrl(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    let id = null, portrait = false;
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0];
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (/^\/(shorts|embed)\//.test(url.pathname)) { const parts = url.pathname.split('/'); portrait = parts[1] === 'shorts'; id = parts[2]; }
    }
    return /^[\w-]{11}$/.test(id || '') ? { id, portrait, original: url.href } : null;
  } catch { return null; }
}

const apiLoads = new WeakMap();
function loadYouTube(doc) {
  const win = doc.defaultView;
  if (win.YT?.Player) return Promise.resolve(win.YT);
  if (apiLoads.has(doc)) return apiLoads.get(doc);
  const load = new Promise((resolve, reject) => {
    const previous = win.onYouTubeIframeAPIReady;
    const timeout = win.setTimeout(() => reject(new Error('YouTube API timeout')), 12000);
    win.onYouTubeIframeAPIReady = () => { win.clearTimeout(timeout); previous?.(); resolve(win.YT); };
    const script = doc.createElement('script'); script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
    script.onerror = () => { win.clearTimeout(timeout); reject(new Error('YouTube API unavailable')); };
    doc.head.appendChild(script);
  });
  apiLoads.set(doc, load); return load;
}

export function GalleryVideo({url, editing, onDimensions}) {
  const parsed = parseYouTubeUrl(url);
  const mount = useRef(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    setError(false);
    if (!parsed || !mount.current) return;
    const host = mount.current, doc = host.ownerDocument;
    let player, cancelled = false;
    loadYouTube(doc).then(api => {
      if (cancelled) return;
      const node = doc.createElement('div'); host.replaceChildren(node);
      player = new api.Player(node, { host:'https://www.youtube-nocookie.com', videoId:parsed.id, playerVars:{autoplay:0, playsinline:1, origin:window.location.origin}, events:{onError:()=>setError(true)} });
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; player?.destroy(); host.replaceChildren(); };
  }, [parsed?.id]);
  if (url?.startsWith('blob:')) return <div className="jt-gallery-youtube"><video controls preload="metadata" src={url} onLoadedMetadata={event=>onDimensions?.(event.currentTarget.videoWidth,event.currentTarget.videoHeight)}/>{editing && <button type="button" data-gallery-video-edit="true">영상 변경</button>}</div>;
  if (editing && !parsed && !url) return <div className="jt-gallery-youtube" data-gallery-video-edit="true"><div className="jt-gallery-youtube-frame"><button type="button" className="jt-gallery-video-overlay">영상 영역 선택 · 주소 수정</button></div></div>;
  if (!parsed) {
    try { const safe = new URL(url); if (['http:','https:'].includes(safe.protocol) && !safe.username && !safe.password) return /\.(mp4|webm)$/i.test(safe.pathname) ? <div className="jt-gallery-youtube"><video controls preload="metadata" src={safe.href} onLoadedMetadata={event=>onDimensions?.(event.currentTarget.videoWidth,event.currentTarget.videoHeight)}>동영상을 재생할 수 없습니다.</video>{editing && <button type="button" data-gallery-video-edit="true">영상 변경</button>}</div> : <div className="jt-gallery-youtube"><a href={safe.href} target="_blank" rel="noreferrer">영상 열기</a>{editing && <button type="button" data-gallery-video-edit="true">영상 주소 편집</button>}</div>; } catch {}
    return null;
  }
  return <div className="jt-gallery-youtube"><div className={'jt-gallery-youtube-frame'+(parsed.portrait?' is-portrait':'')}><div ref={mount} />{editing && <button type="button" className="jt-gallery-video-edit-button" data-gallery-video-edit="true" aria-label="영상 주소 편집">✎</button>}</div>{error && <p className="jt-gallery-video-error" role="alert">영상을 불러올 수 없거나 외부 재생이 제한되어 있습니다. 원본 영상에서 확인해 주세요.</p>}<p><a href={parsed.original} target="_blank" rel="noreferrer">유튜브에서 보기 ↗</a></p></div>;
}
