// Resolve links without allowing external URLs to become editor routes.
export function resolveEditorDestination(href, origin, currentPath, programs, digitalItems = [], galleryItems = []) {
  if (!href) return null;
  let url;
  try { url = new URL(href, origin + currentPath); } catch { return null; }
  if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  let path = url.pathname.replace(/\/$/, '') || '/';
  if (path === '/apps' && url.hash) {
    let id; try { id = decodeURIComponent(url.hash.slice(1)); } catch { return null; }
    if (programs.some(item => item.id === id)) path = '/apps/' + encodeURIComponent(id);
    else if (path === currentPath) return null;
  } else if (url.hash && path === currentPath) return null;
  if (path === '/' || path === '/apps' || path === '/digital' || path === '/gallery' || path === '/about') return {path, available:true};
  if (path.startsWith('/apps/')) {
    let id; try { id = decodeURIComponent(path.slice(6)); } catch { return null; }
    if (programs.some(item => item.id === id)) return {path:'/apps/'+encodeURIComponent(id), id, available:true};
  }
  if (path.startsWith('/digital/')) {
    let id; try { id = decodeURIComponent(path.slice(9)); } catch { return null; }
    if (digitalItems.some(item => item.id === id)) return {path:'/digital/'+encodeURIComponent(id), id, available:true};
  }
  if (path.startsWith('/gallery/')) {
    let id; try { id = decodeURIComponent(path.slice(9)); } catch { return null; }
    if (galleryItems.some(item => item.id === id)) return {path:'/gallery/'+encodeURIComponent(id), id, available:true};
  }
  return {path, available:false};
}
