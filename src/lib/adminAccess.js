// The server validates the session; locally cached identity is never authority.
export async function readAdminAccess(client) {
  const { data, error } = await client.auth.getUser();
  if (error) {
    if (error.name === 'AuthSessionMissingError') return { user: null, isAdmin: false };
    throw new Error('로그인 상태를 확인하지 못했습니다. 다시 로그인해 주세요.');
  }
  if (!data.user) return { user: null, isAdmin: false };
  const membership = await client.from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle();
  if (membership.error) throw new Error('관리자 권한을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  return { user: data.user, isAdmin: membership.data?.user_id === data.user.id };
}
