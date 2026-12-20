import type { H3Event } from 'h3'

export async function djangoFetch<T = any>(
  event: H3Event,
  path: string,
  options: any = {}
): Promise<T> {
  const config = useRuntimeConfig()
  const token = getCookie(event, 'auth_token')

  if (!token) {
    throw createError({ statusCode: 401, statusMessage: 'Not logged in. Please log in again.' })
  }

  try {
    return await $fetch<T>(`${config.djangoBaseUrl}${path}`, {
      ...options,
      headers: { ...(options.headers || {}), Authorization: `Token ${token}` },
    })
  } catch (err: any) {
    console.error('[django]', path, config.djangoBaseUrl, err?.statusCode, err?.data ?? err?.message)

    const d = err?.data
    const msg =
      d?.error ||
      d?.detail ||
      (d && typeof d === 'object' ? Object.values(d).flat().join(' ') : '') ||
      'Request to server failed.'
    throw createError({ statusCode: err?.statusCode || 500, statusMessage: msg })
  }
}

// Turns a Django file path (e.g. "/media/x.jpg") into a full URL the browser can load.
// Full http(s) URLs and data: URLs (photos stored in the database) are left as they are.
function toAbsoluteUrl(value: any): string | null {
  if (!value || typeof value !== 'string') return null
  if (/^(https?:|data:)/i.test(value)) return value
  const base = String(useRuntimeConfig().djangoBaseUrl || '').replace(/\/$/, '')
  return `${base}${value.startsWith('/') ? '' : '/'}${value}`
}

export function mapEnforcer(e: any) {
  return {
    id: e.id,
    name: e.full_name ?? e.name ?? '',
    officer_code: e.badge_id ?? '',
    phone_number: e.contact_number ?? '',
    status: (e.is_on_duty ?? true) ? 'Active' : 'Inactive',
    zone: e.assigned_area ?? e.zone ?? '—',
    violation_count: e.violation_count ?? 0,
    photo_url: toAbsoluteUrl(
      e.photo_data_url ??
        e.profile_photo_url ??
        e.profile_picture ??
        e.profile_photo ??
        e.photo ??
        e.photo_url ??
        e.avatar ??
        null
    ),
  }
}