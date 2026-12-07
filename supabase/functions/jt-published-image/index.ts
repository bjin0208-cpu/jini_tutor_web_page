// SUPERSEDED: private image delivery; do not deploy. Public Storage design pending.
// Review only: do not deploy until RLS, secret handling and endpoint tests pass.
// Configure JWT verification off for public image requests when deploying.
import { createClient } from 'npm:@supabase/supabase-js@2'

const url = Deno.env.get('SUPABASE_URL')
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const pagePattern = /^[a-z][a-z0-9_-]{0,63}$/
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
const missing = () => new Response('Not found', { status: 404, headers })

function containsAsset(value: unknown, target: string): boolean {
  if (typeof value === 'string') return value === target
  if (Array.isArray(value)) return value.some((v) => containsAsset(v, target))
  if (value && typeof value === 'object') return Object.values(value).some((v) => containsAsset(v, target))
  return false
}

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return missing()
  if (!url || !serviceKey) return new Response('Unavailable', { status: 503, headers })
  const params = new URL(req.url).searchParams
  const page = params.get('page') ?? ''
  const id = params.get('id') ?? ''
  if (!pagePattern.test(page) || !uuid.test(id)) return missing()
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  try {
    const published = await db.from('jt_pages_published').select('content').eq('page_key', page).maybeSingle()
    if (published.error || !published.data || !containsAsset(published.data.content, `asset://${id}`)) return missing()
    const asset = await db.from('jt_page_assets').select('object_path').eq('id', id).eq('page_key', page).maybeSingle()
    if (asset.error || !asset.data) return missing()
    const file = await db.storage.from('jt-page-drafts').download(asset.data.object_path)
    if (file.error || !file.data || !['image/png', 'image/webp', 'image/jpeg', 'image/avif'].includes(file.data.type)) return missing()
    return new Response(req.method === 'HEAD' ? null : file.data, { headers: { ...headers, 'Content-Type': file.data.type, 'Content-Disposition': 'inline' } })
  } catch {
    return new Response('Unavailable', { status: 503, headers })
  }
})
