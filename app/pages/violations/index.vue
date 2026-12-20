<template>
  <div>
    <div class="mb-6 flex items-center">
      <span class="w-1 h-8 rounded-full bg-[#2952D9] mr-3"></span>
      <div>
        <h1 class="text-3xl font-bold text-[#0F1F4D]">All violations</h1>
      </div>
    </div>

    <div class="flex gap-3 mb-6">
      <input v-model="search" type="text" placeholder="Search plate, clamp ID, reason or location..." class="flex-1 bg-white text-[#0F1F4D] placeholder-[#9AA6C0] rounded-xl px-4 py-3 text-sm shadow-[0_4px_16px_rgba(15,31,77,0.06)] focus:outline-none focus:ring-2 focus:ring-[#2952D9]" />
      <div class="relative">
        <select v-model="statusFilter" class="appearance-none h-full bg-white text-[#0F1F4D] rounded-xl pl-4 pr-10 py-3 text-sm shadow-[0_4px_16px_rgba(15,31,77,0.06)] focus:outline-none focus:ring-2 focus:ring-[#2952D9] cursor-pointer">
          <option value="">All status</option>
          <option>Unpaid</option>
          <option>Paid</option>
          <option>Declined</option>
        </select>
        <svg class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A99]" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 8l5 5 5-5" />
        </svg>
      </div>
    </div>

    <div class="bg-white rounded-2xl shadow-[0_4px_16px_rgba(15,31,77,0.06)]">
      <div v-if="loading" class="p-10 text-center text-[#9AA6C0] text-sm">Loading...</div>
      <template v-else>
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-[#6B7A99] border-b border-[#E8EDF7]">
              <th class="px-6 py-4 font-medium">Plate</th>
              <th v-if="showClampColumn" class="px-6 py-4 font-medium">Clamp ID</th>
              <th class="px-6 py-4 font-medium">{{ violationHeader }}</th>
              <th class="px-6 py-4 font-medium">Location</th>
              <th class="px-6 py-4 font-medium">Officer</th>
              <th class="px-6 py-4 font-medium">Date</th>
              <th class="px-6 py-4 font-medium">Status</th>
              <th class="px-6 py-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#F0F4FB]">
            <tr
              v-for="row in paginated"
              :key="row.key"
              class="text-[#3B4A6B] hover:bg-[#F7F9FD] cursor-pointer transition-colors"
              @click="openRow(row)"
            >
              <td class="px-6 py-4 font-semibold text-[#0F1F4D]">{{ row.plate_number }}</td>
              <td v-if="showClampColumn" class="px-6 py-4">{{ row.is_detection ? '' : (row.clamp_id || '—') }}</td>
              <td class="px-6 py-4">{{ violationOrReason(row) }}</td>
              <td class="px-6 py-4">{{ row.location }}</td>
              <td class="px-6 py-4">{{ officerName(row) }}</td>
              <td class="px-6 py-4">{{ row.datetime }}</td>
              <td class="px-6 py-4">
                <span :class="statusClass(row.status)" class="px-3 py-1 rounded-full text-xs font-semibold">
                  {{ row.status }}
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <button
                  type="button"
                  class="px-4 py-1.5 rounded-lg bg-[#2952D9] text-white text-xs font-semibold hover:bg-[#1F42B8] transition-colors"
                  @click.stop="openRow(row)"
                >
                  View
                </button>
              </td>
            </tr>
            <tr v-if="!paginated.length">
              <td :colspan="showClampColumn ? 8 : 7" class="px-6 py-10 text-center text-[#9AA6C0]">No violations found</td>
            </tr>
          </tbody>
        </table>

        <!-- Pagination -->
        <div
          v-if="filtered.length"
          class="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t border-[#E8EDF7]"
        >
          <div class="flex items-center gap-3 text-xs text-[#6B7A99]">
            <span>Showing {{ rangeStart }}–{{ rangeEnd }} of {{ filtered.length }}</span>
            <div class="relative">
              <select v-model.number="pageSize" class="appearance-none bg-[#F0F4FB] text-[#0F1F4D] rounded-lg pl-3 pr-8 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#2952D9] cursor-pointer">
                <option v-for="n in [10, 25, 50, 100]" :key="n" :value="n">{{ n }} / page</option>
              </select>
              <svg class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6B7A99]" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 8l5 5 5-5" />
              </svg>
            </div>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              class="w-9 h-9 rounded-lg text-sm font-semibold text-[#0F1F4D] bg-[#F0F4FB] hover:bg-[#E0E8F8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              :disabled="page === 1"
              aria-label="Previous page"
              @click="page--"
            >
              &lt;
            </button>

            <template v-for="(p, i) in pageNumbers" :key="i">
              <span v-if="p === '...'" class="w-9 h-9 flex items-center justify-center text-[#9AA6C0]">…</span>
              <button
                v-else
                type="button"
                class="w-9 h-9 rounded-lg text-sm font-semibold transition-colors"
                :class="p === page ? 'bg-[#2952D9] text-white' : 'text-[#3B4A6B] hover:bg-[#F0F4FB]'"
                @click="page = p as number"
              >
                {{ p }}
              </button>
            </template>

            <button
              type="button"
              class="w-9 h-9 rounded-lg text-sm font-semibold text-[#0F1F4D] bg-[#F0F4FB] hover:bg-[#E0E8F8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              :disabled="page === totalPages"
              aria-label="Next page"
              @click="page++"
            >
              &gt;
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Details modal -->
    <Teleport to="body">
      <div
        v-if="selected"
        class="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1A3B]/60 backdrop-blur-sm p-4"
        @click.self="selected = null"
      >
        <div class="bg-white rounded-3xl shadow-[0_8px_32px_rgba(11,26,59,0.35)] w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">

          <!-- Header -->
          <div class="bg-gradient-to-br from-[#0B1A3B] via-[#1B3262] to-[#2952D9] text-white px-8 py-6 flex items-start justify-between">
            <div>
              <div class="text-sm text-white/60">{{ selected.is_detection ? 'Decline details' : 'Violation details' }}</div>
              <div class="text-3xl font-bold mt-1">{{ selected.plate_number }}</div>
              <div class="text-sm text-white/70 mt-1">{{ violationOrReason(selected) }}</div>
            </div>
            <div class="flex items-center gap-3">
              <span :class="statusClass(selected.status)" class="px-3 py-1 rounded-full text-xs font-semibold">
                {{ selected.status }}
              </span>
              <button class="text-white/70 hover:text-white text-2xl leading-none" @click="selected = null">&times;</button>
            </div>
          </div>

          <!-- Body -->
          <div class="p-8 overflow-y-auto space-y-8">

            <div>
              <div class="flex items-center mb-4">
                <span class="w-1 h-5 rounded-full bg-[#2952D9] mr-3"></span>
                <h3 class="text-lg font-semibold text-[#0F1F4D]">Details</h3>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div
                  v-for="d in details"
                  :key="d.label"
                  class="bg-[#F0F4FB] rounded-2xl px-5 py-4"
                  :class="d.wide ? 'col-span-2' : ''"
                >
                  <div class="text-xs text-[#6B7A99] mb-1">{{ d.label }}</div>
                  <div class="text-sm font-semibold text-[#0F1F4D] break-words whitespace-pre-wrap">{{ d.value }}</div>
                </div>
              </div>
            </div>

            <div>
              <div class="flex items-center mb-4">
                <span class="w-1 h-5 rounded-full bg-[#2952D9] mr-3"></span>
                <h3 class="text-lg font-semibold text-[#0F1F4D]">Proof images</h3>
                <span class="ml-2 text-xs text-[#6B7A99]">({{ images.length }})</span>
              </div>
              <div v-if="images.length" class="grid grid-cols-2 gap-4">
                <div v-for="(src, i) in images" :key="i">
                  <img
                    :src="src"
                    alt="Proof"
                    class="w-full h-56 object-cover rounded-2xl cursor-zoom-in bg-[#F0F4FB]"
                    @click="zoom = src"
                  />
                  <div v-if="selected.imageInfo?.[i]" class="mt-2 text-xs text-[#6B7A99]">
                    <div v-if="selected.imageInfo[i].place" class="font-semibold text-[#3B4A6B]">
                      {{ selected.imageInfo[i].place }}
                    </div>
                    <span>{{ selected.imageInfo[i].time }}</span>
                    <a
                      v-if="selected.imageInfo[i].map"
                      :href="selected.imageInfo[i].map"
                      target="_blank"
                      rel="noopener"
                      class="ml-2 font-semibold text-[#2952D9] hover:underline"
                    >View on map</a>
                  </div>
                </div>
              </div>
              <div v-else class="bg-[#F0F4FB] rounded-2xl p-8 text-center text-sm text-[#9AA6C0]">
                {{ imagesLoading ? 'Loading...' : 'No images uploaded' }}
              </div>
              <div v-if="selected.imageInfo?.length || selected.videoInfo?.length" class="mt-2 text-[10px] text-[#9AA6C0]">
                Place names © OpenStreetMap contributors
              </div>
            </div>

            <div v-if="videos.length">
              <div class="flex items-center mb-4">
                <span class="w-1 h-5 rounded-full bg-[#2952D9] mr-3"></span>
                <h3 class="text-lg font-semibold text-[#0F1F4D]">Video proof</h3>
                <span class="ml-2 text-xs text-[#6B7A99]">({{ videos.length }})</span>
              </div>
              <div class="space-y-4">
                <div v-for="(src, i) in videos" :key="i">
                  <video
                    :src="src"
                    controls
                    preload="metadata"
                    class="w-full max-h-96 rounded-2xl bg-black"
                  ></video>
                  <div v-if="selected.videoInfo?.[i]" class="mt-2 text-xs text-[#6B7A99]">
                    <div v-if="selected.videoInfo[i].place" class="font-semibold text-[#3B4A6B]">
                      {{ selected.videoInfo[i].place }}
                    </div>
                    <span>{{ selected.videoInfo[i].time }}</span>
                    <a
                      v-if="selected.videoInfo[i].map"
                      :href="selected.videoInfo[i].map"
                      target="_blank"
                      rel="noopener"
                      class="ml-2 font-semibold text-[#2952D9] hover:underline"
                    >View on map</a>
                  </div>
                </div>
              </div>
            </div>

            <!-- Signatures (side by side when Paid) -->
            <div v-if="!selected.is_detection" class="grid gap-4" :class="selected.status === 'Paid' ? 'grid-cols-2' : 'grid-cols-1'">
              <!-- Enforcer signature -->
              <div>
                <div class="flex items-center mb-4">
                  <span class="w-1 h-5 rounded-full bg-[#2952D9] mr-3"></span>
                  <h3 class="text-lg font-semibold text-[#0F1F4D]">Enforcer signature</h3>
                </div>
                <div class="bg-[#F0F4FB] rounded-2xl p-6 flex flex-col items-center h-[calc(100%-2.25rem)] justify-center">
                  <img
                    v-if="signature"
                    :src="signature"
                    alt="Enforcer signature"
                    class="max-h-32 object-contain bg-white rounded-xl px-6 py-3 cursor-zoom-in"
                    @click="zoom = signature"
                  />
                  <div v-else class="text-sm text-[#9AA6C0]">
                    {{ imagesLoading ? 'Loading...' : 'No signature uploaded' }}
                  </div>
                  <div class="mt-3 text-xs text-[#6B7A99]">
                    {{ officerName(selected) }}
                  </div>
                </div>
              </div>

              <!-- Violator signature (Paid tickets only, captured on the web settlement page) -->
              <div v-if="selected.status === 'Paid'">
                <div class="flex items-center mb-4">
                  <span class="w-1 h-5 rounded-full bg-[#2952D9] mr-3"></span>
                  <h3 class="text-lg font-semibold text-[#0F1F4D]">Violator signature</h3>
                </div>
                <div class="bg-[#F0F4FB] rounded-2xl p-6 flex flex-col items-center h-[calc(100%-2.25rem)] justify-center">
                  <img
                    v-if="violatorSignature"
                    :src="violatorSignature"
                    alt="Violator signature"
                    class="max-h-32 object-contain bg-white rounded-xl px-6 py-3 cursor-zoom-in"
                    @click="zoom = violatorSignature"
                  />
                  <div v-else class="text-sm text-[#9AA6C0]">
                    {{ imagesLoading ? 'Loading...' : 'No signature on file' }}
                  </div>
                  <div class="mt-3 text-xs text-[#6B7A99]">
                    {{ selected.owner_name ?? 'N/A' }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Image zoom -->
      <div
        v-if="zoom"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6 cursor-zoom-out"
        @click="zoom = null"
      >
        <img :src="zoom" alt="Proof" class="max-w-full max-h-full rounded-2xl bg-white" />
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
const search = ref('')
const statusFilter = ref('')
const tickets = ref<any[]>([])
const declined = ref<any[]>([])
const loading = ref(true)
const selected = ref<any | null>(null)
const zoom = ref<string | null>(null)
const imagesLoading = ref(false)

// Pagination
const page = ref(1)
const pageSize = ref(10)

function formatDate(value: any) {
  if (!value) return 'N/A'
  const d = new Date(value)
  if (isNaN(d.getTime())) return String(value)
  return d.toLocaleString('en-US', {
    month: 'short', day: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

// Officer shown by name only (no badge ID)
function officerName(row: any) {
  return row?.officers?.name ?? row?.officers?.officer_code ?? 'N/A'
}

// A declined detection has no violation: it shows the decline reason instead
function violationOrReason(row: any) {
  return row?.is_detection ? (row.reason || 'No reason given') : row?.violation
}

// Table columns: the Declined filter shows Reason and hides Clamp ID (declines have none)
const showClampColumn = computed(() => statusFilter.value !== 'Declined')
const violationHeader = computed(() => {
  if (statusFilter.value === 'Declined') return 'Reason'
  if (!statusFilter.value) return 'Violation / Reason'
  return 'Violation'
})

// Reload only the tickets (used on focus so a ticket settled elsewhere shows as Paid)
async function loadTickets() {
  try {
    tickets.value = await $fetch<any[]>('/api/violations')
  } catch (error) {
    console.error(error)
  }
}

function onWindowFocus() {
  loadTickets()
}

onMounted(async () => {
  const [ticketsRes, declinedRes] = await Promise.allSettled([
    $fetch<any[]>('/api/violations'),
    $fetch<any[]>('/api/detections'),
  ])

  if (ticketsRes.status === 'fulfilled') {
    tickets.value = ticketsRes.value
  } else {
    console.error(ticketsRes.reason)
  }

  if (declinedRes.status === 'fulfilled') {
    // declined detections shaped like ticket rows (reason instead of violation)
    declined.value = declinedRes.value.map((d: any) => ({
      key: `d-${d.id}`,
      id: d.id,
      plate_number: d.plate_number ?? '',
      reason: d.decline_reason || 'No reason given',
      location: d.location,
      officers: d.declined_by
        ? { name: d.declined_by, officer_code: d.declined_by_badge }
        : null,
      is_detection: true,
      datetime: formatDate(d.declined_at ?? d.detected_at),
      status: 'Declined',
      decline_notes: d.decline_notes ?? '',
      images: [],
      videos: [],
      signature: d.declined_by_signature ?? d.signature ?? '',
      sort_time: new Date(d.declined_at ?? d.detected_at).getTime() || 0,
    }))
  } else {
    console.error(declinedRes.reason)
  }

  loading.value = false
  window.addEventListener('focus', onWindowFocus)
})

onBeforeUnmount(() => {
  window.removeEventListener('focus', onWindowFocus)
})

// tickets + declined detections in one list, newest first
const violations = computed(() =>
  [
    ...tickets.value.map((t) => ({
      ...t,
      key: `t-${t.id}`,
      sort_time: new Date(t.datetime).getTime() || 0,
    })),
    ...declined.value,
  ].sort((a, b) => b.sort_time - a.sort_time)
)

const filtered = computed(() =>
  violations.value.filter((v) => {
    const s = search.value.toLowerCase()
    const matchSearch =
      (v.plate_number ?? '').toLowerCase().includes(s) ||
      (v.clamp_id ?? '').toLowerCase().includes(s) ||
      (v.reason ?? '').toLowerCase().includes(s) ||
      (v.location ?? '').toLowerCase().includes(s)
    const matchStatus = !statusFilter.value || v.status === statusFilter.value
    return matchSearch && matchStatus
  })
)

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))

const paginated = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const rangeStart = computed(() => (filtered.value.length ? (page.value - 1) * pageSize.value + 1 : 0))
const rangeEnd = computed(() => Math.min(page.value * pageSize.value, filtered.value.length))

// Page buttons with ellipsis: 1 ... 4 5 6 ... 100
const pageNumbers = computed<(number | string)[]>(() => {
  const t = totalPages.value
  const c = page.value
  if (t <= 7) return Array.from({ length: t }, (_, i) => i + 1)

  const nums = [...new Set([1, t, c - 1, c, c + 1])]
    .filter((n) => n >= 1 && n <= t)
    .sort((a, b) => a - b)

  const result: (number | string)[] = []
  let prev = 0
  for (const n of nums) {
    if (prev && n - prev > 1) result.push('...')
    result.push(n)
    prev = n
  }
  return result
})

// Go back to page 1 when the filters change
watch([search, statusFilter, pageSize], () => {
  page.value = 1
})

// Keep the page valid if the data shrinks
watch(totalPages, (t) => {
  if (page.value > t) page.value = t
})

// Fields not shown in the details grid
const HIDDEN_KEYS = [
  'id', 'key', 'sort_time', 'officers', 'officer_id', 'images', 'videos', 'evidence',
  'imageInfo', 'videoInfo',
  'is_detection', 'declined_by', 'declined_by_badge',
  'signature', 'enforcer_signature', 'declined_by_signature',
  'violator_signature',
  'has_signature', 'signature_url', 'has_enforcer_signature',
  'date_paid_iso',
]

// Payment fields: only shown on tickets that are Paid
const PAYMENT_KEYS = [
  'date_paid',
  'date_paid_iso',
  'paid_at',
  'receipt_number',
  'owner_name',
  'amount_paid',
  'payment_method',
  'remarks',
  'processed_by',
]

const LABELS: Record<string, string> = {
  clamp_id: 'Clamp ID',
  date_paid: 'Date paid',
  paid_at: 'Paid at',
  receipt_number: 'Receipt no.',
  owner_name: 'Paid by',
  amount_paid: 'Amount paid',
  payment_method: 'Payment method',
  remarks: 'Remarks',
  processed_by: 'Processed by',
}

const images = computed<string[]>(() => selected.value?.images ?? [])
const videos = computed<string[]>(() => selected.value?.videos ?? [])

// Place, capture time and map link of a photo or video (no raw coordinates shown)
function proofInfo(g: any) {
  const hasCoords = g.latitude != null && g.longitude != null
  return {
    place: g.address ?? '',
    time: g.captured_at ? formatDate(g.captured_at) : '',
    map: hasCoords ? `https://www.google.com/maps?q=${g.latitude},${g.longitude}` : '',
  }
}

// Ticket proofs with their geotags; empty when the ticket has no evidence list
function ticketProofs(list: any[] = []) {
  if (!list.length) return {}
  const photos = list.filter((e) => e.type !== 'video')
  const clips = list.filter((e) => e.type === 'video')
  return {
    images: photos.map((e) => e.url),
    imageInfo: photos.map(proofInfo),
    videos: clips.map((e) => e.url),
    videoInfo: clips.map(proofInfo),
  }
}

// Signature source: URL, data URI, or raw base64
function toSrc(raw: string) {
  if (!raw) return ''
  if (/^(https?:|data:|\/)/.test(raw)) return raw
  return `data:image/png;base64,${raw}`
}

// Enforcer signature from the mobile app
const signature = computed<string>(() =>
  toSrc(
    selected.value?.signature ||
    selected.value?.enforcer_signature ||
    selected.value?.officers?.signature ||
    ''
  )
)

// Violator signature, captured on the web settlement page
const violatorSignature = computed<string>(() => toSrc(selected.value?.violator_signature ?? ''))

// Open a row. For tickets, always load the full record: it carries the media and
// both signatures already embedded, so the modal does not depend on extra image routes.
async function openRow(row: any) {
  // Tickets start with blank signatures ("Loading...") until the full record arrives
  selected.value = row.is_detection
    ? row
    : { ...row, signature: '', enforcer_signature: '', violator_signature: '' }

  if (row.is_detection) {
    imagesLoading.value = true
    try {
      const full = await $fetch<any>(`/api/detections/${row.id}`)
      if (selected.value?.key === row.key) {
        // The AI camera photo has no geotag (null): keep only the enforcer's photos
        const photos = (full.images ?? [])
          .map((src: string, i: number) => ({ src, geo: full.photo_geo?.[i] }))
          .filter((p: any) => p.geo)
        const clips = full.videos ?? []
        selected.value = {
          ...row,
          images: photos.map((p: any) => p.src),
          imageInfo: photos.map((p: any) => proofInfo(p.geo)),
          videos: clips.map((v: any) => v.url),
          videoInfo: clips.map(proofInfo),
        }
      }
    } catch (error) {
      console.error(error)
    }
    imagesLoading.value = false
    return
  }

  if (!row.transaction_code) return

  imagesLoading.value = true
  try {
    const full = await $fetch<any>(`/api/settlement/${encodeURIComponent(row.transaction_code)}`)
    if (selected.value?.key === row.key) {
      selected.value = {
        ...row,
        images: full.images ?? row.images ?? [],
        videos: full.videos ?? row.videos ?? [],
        signature: full.enforcer_signature || full.signature || '',
        violator_signature: full.violator_signature || '',
        ...ticketProofs(full.evidence),
      }
    }
  } catch (error) {
    console.error(error)
  }
  imagesLoading.value = false
}

type DetailItem = { label: string; value: string; wide?: boolean }

const details = computed<DetailItem[]>(() => {
  if (!selected.value) return []
  const row = selected.value

  // Declined detection: Reason instead of Violation, notes as a full-width block
  if (row.is_detection) {
    return [
      { label: 'Officer', value: officerName(row) },
      { label: 'Plate number', value: row.plate_number || 'N/A' },
      { label: 'Reason', value: row.reason || 'N/A' },
      { label: 'Location', value: row.location || 'N/A' },
      { label: 'Datetime', value: row.datetime || 'N/A' },
      { label: 'Status', value: row.status },
      { label: 'Decline notes', value: row.decline_notes || 'No notes provided', wide: true },
    ]
  }

  const isPaid = row.status === 'Paid'
  const list: DetailItem[] = [{ label: 'Officer', value: officerName(row) }]
  for (const [key, val] of Object.entries(row)) {
    if (HIDDEN_KEYS.includes(key)) continue

    if (PAYMENT_KEYS.includes(key)) {
      if (!isPaid) continue                    // unpaid: no payment details
      if (key === 'remarks' && !val) continue  // skip empty remarks
    }

    list.push({ label: LABELS[key] ?? formatLabel(key), value: formatValue(key, val) })
  }
  return list
})

function formatLabel(key: string) {
  const s = key.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatValue(key: string, val: any) {
  if (val === null || val === undefined || val === '') return 'N/A'
  if (key === 'amount_paid' && !isNaN(Number(val))) {
    return `₱${Number(val).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  if (typeof val === 'boolean') return val ? 'Yes' : 'No'
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

function statusClass(status: string) {
  return (
    {
      Unpaid: 'bg-[#FDEBC8] text-[#D98A12]',
      Paid: 'bg-[#DCF5E4] text-[#1F9D55]',
      Declined: 'bg-[#FDE3E3] text-[#D93A3A]',
    } as Record<string, string>
  )[status] ?? 'bg-[#F0F4FB] text-[#6B7A99]'
}
</script>