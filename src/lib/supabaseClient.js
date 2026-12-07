import { createClient } from '@supabase/supabase-js';

export const HOMEPAGE_IMAGES_BUCKET = 'homepage-images';

let client;

// Lazy initialization: importing this module never contacts Supabase.
// The Auth UI calls this shared client.
export function getSupabaseClient() {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) {
    throw new Error('Supabase 연결 전에 .env.local의 URL과 Publishable key를 입력하세요.');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error('Supabase Project URL 형식을 확인하세요.');
  }
  if (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password) {
    throw new Error('Supabase Project URL은 인증 정보가 없는 HTTPS 주소여야 합니다.');
  }
  // Accept only the requested public key format, never secret/service-role keys.
  if (!key.startsWith('sb_publishable_')) {
    throw new Error('Publishable key만 사용할 수 있습니다. Secret/service_role 키를 입력하지 마세요.');
  }

  client = createClient(url, key, {
    // Persist only the Auth session; homepage content is stored in the database.
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}
