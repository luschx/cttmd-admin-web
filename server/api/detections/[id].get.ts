import { reverseGeocode } from '../../utils/reverseGeocode'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const data: any = await djangoFetch(event, `/api/detections/${id}/declined-detail/`)

  // Barangay-level address from the coordinates; keeps the saved one if that fails
  const detailed = async (geo: any) => {
    if (!geo || geo.latitude == null || geo.longitude == null) return geo
    const address = await reverseGeocode(Number(geo.latitude), Number(geo.longitude))
    return { ...geo, address: address ?? geo.address ?? '' }
  }

  // One at a time to respect the map service's request limit
  const photo_geo: any[] = []
  for (const geo of data.photo_geo ?? []) photo_geo.push(await detailed(geo))
  const videos: any[] = []
  for (const video of data.videos ?? []) videos.push(await detailed(video))

  return { ...data, photo_geo, videos }
})