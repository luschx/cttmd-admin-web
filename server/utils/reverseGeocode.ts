const cache = new Map<string, string>()

// Turns coordinates into "Road, Brgy. Name, City" using OpenStreetMap
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`
  const hit = cache.get(key)
  if (hit) return hit

  try {
    const res: any = await $fetch('https://nominatim.openstreetmap.org/reverse', {
      params: {
        lat,
        lon: lng,
        format: 'jsonv2',
        zoom: 18,
        addressdetails: 1,
        'accept-language': 'en',
      },
      headers: { 'User-Agent': 'CTTMD-Admin/1.0 (school project)' },
      timeout: 5000,
    })

    const a = res?.address ?? {}
    // In the Philippines, OpenStreetMap usually returns the barangay as one of these
    const rawBrgy = a.suburb || a.village || a.neighbourhood || a.quarter || a.hamlet || ''
    const brgy = rawBrgy
      ? /^(brgy|barangay)/i.test(rawBrgy) ? rawBrgy : `Brgy. ${rawBrgy}`
      : ''
    const city = a.city || a.town || a.municipality || ''

    const label = [a.road, brgy, city].filter(Boolean).join(', ') || res?.display_name || null
    if (label) cache.set(key, label)
    return label
  } catch {
    return null
  }
}