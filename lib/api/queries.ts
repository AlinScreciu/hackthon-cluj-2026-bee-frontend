'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type {
  User, Apiary, Parcel, SprayReport, AlertView,
  CascadeStatus, Substance, Weather, DamageClaim, LedgerEventSummary,
  LedgerEvent,
  RiskPreview, RiskPreviewRequest,
  UploadSignRequest, SignedUploadResponse, DamageClaimCreate,
  FarmerSummary, FarmerDetail, ANFExportRequest,
} from './types'

export const keys = {
  me: ['me'] as const,
  apiaries: ['apiaries'] as const,
  apiary: (id: string) => ['apiaries', id] as const,
  parcels: ['parcels'] as const,
  parcel: (id: string) => ['parcels', id] as const,
  sprayReports: (status?: string) => ['spray-reports', status] as const,
  sprayReport: (id: string) => ['spray-reports', id] as const,
  cascadeStatus: (id: string) => ['cascade-status', id] as const,
  alerts: (status?: string) => ['alerts', status] as const,
  alert: (id: string) => ['alerts', id] as const,
  substances: ['substances'] as const,
  weather: (lat?: number, lng?: number) => ['weather', lat, lng] as const,
  mapData: (bbox?: string) => ['map-data', bbox] as const,
  farmers: ['farmers'] as const,
  farmer: (id: string) => ['farmers', id] as const,
  damageClaims: ['damage-claims'] as const,
  damageClaim: (id: string) => ['damage-claims', id] as const,
  events: ['events'] as const,
}

export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: () => api.get<{ user: User }>('/auth/me'),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useApiaries() {
  return useQuery({
    queryKey: keys.apiaries,
    queryFn: () => api.get<{ items: Apiary[] }>('/apiaries'),
  })
}

export function useApiary(id: string) {
  return useQuery({
    queryKey: keys.apiary(id),
    queryFn: () => api.get<{ apiary: Apiary; history: LedgerEventSummary[] }>(`/apiaries/${id}`),
  })
}

export function useParcels() {
  return useQuery({
    queryKey: keys.parcels,
    queryFn: () => api.get<{ items: Parcel[] }>('/parcels'),
  })
}

export function useSprayReports(status?: 'active' | 'past', opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: keys.sprayReports(status),
    queryFn: () => api.get<{ items: SprayReport[]; next_cursor: string | null }>(
      `/spray-reports${status ? `?status=${status}` : ''}`
    ),
    enabled: opts?.enabled ?? true,
  })
}

export function useSprayReport(id: string) {
  return useQuery({
    queryKey: keys.sprayReport(id),
    queryFn: () => api.get<{ spray_report: SprayReport; cascade: CascadeStatus; history: LedgerEventSummary[] }>(`/spray-reports/${id}`),
  })
}

export function useCascadeStatus(sprayId: string) {
  return useQuery({
    queryKey: keys.cascadeStatus(sprayId),
    queryFn: () => api.get<CascadeStatus>(`/spray-reports/${sprayId}/cascade-status`),
    refetchInterval: (q) =>
      q.state.data?.overall_status === 'complete' ? false : 2000,
    refetchIntervalInBackground: false,
    staleTime: 0,
  })
}

export function useAlerts(status?: 'active' | 'all', opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: keys.alerts(status),
    queryFn: () => api.get<{ items: AlertView[] }>(
      `/alerts${status ? `?status=${status}` : ''}`
    ),
    enabled: opts?.enabled ?? true,
  })
}

export function useAlert(id: string) {
  return useQuery({
    queryKey: keys.alert(id),
    queryFn: () => api.get<{ alert: AlertView; spray_report: SprayReport }>(`/alerts/${id}`),
  })
}

export function useSubstances() {
  return useQuery({
    queryKey: keys.substances,
    queryFn: () => api.get<{ items: Substance[] }>('/reference/substances'),
    staleTime: Infinity,
  })
}

export function useWeather(lat?: number, lng?: number) {
  return useQuery({
    queryKey: keys.weather(lat, lng),
    queryFn: () => api.get<Weather>(`/reference/weather?lat=${lat}&lng=${lng}`),
    enabled: typeof lat === 'number' && typeof lng === 'number',
    staleTime: 5 * 60 * 1000,
  })
}

// useRiskPreview drives the AI risk assessment shown on the new-spray form.
// The form passes the current values; we debounce client-side and only fire
// when the required subset is present.
export function useRiskPreview(req: RiskPreviewRequest | null) {
  return useQuery({
    queryKey: ['risk-preview', req] as const,
    queryFn: () => api.post<RiskPreview>('/spray-reports/risk-preview', req!),
    enabled: !!req,
    staleTime: 30 * 1000,
    retry: false,
  })
}

export function useInspectorMapData(bbox?: string) {
  return useQuery({
    queryKey: keys.mapData(bbox),
    queryFn: () => api.get<{
      apiaries: {
        id: string; name: string; owner_id: string; owner_name: string;
        lat: number; lng: number; status: string; hive_count: number;
      }[]
      active_sprays: {
        id: string; lat: number; lng: number; toxicity: string;
        scheduled_at: string; radius_m: number;
      }[]
      damage_claims: {
        id: string; lat: number; lng: number; status: string;
      }[]
    }>(`/inspector/map-data${bbox ? `?bbox=${bbox}` : ''}`),
    refetchInterval: 30000,
  })
}

export function useFarmers() {
  return useQuery({
    queryKey: keys.farmers,
    queryFn: () => api.get<{ items: FarmerSummary[] }>('/inspector/farmers'),
  })
}

export function useFarmer(id: string) {
  return useQuery({
    queryKey: keys.farmer(id),
    queryFn: () => api.get<FarmerDetail>(`/inspector/farmers/${id}`),
    enabled: !!id,
  })
}

// useANFExport posts a date range to /spray-reports/anf-export and triggers a
// browser download for the returned application/pdf blob. Returns the mutation
// so callers can disable a button while in-flight and show toast on error.
export function useANFExport() {
  return useMutation({
    mutationFn: async (req: ANFExportRequest) => {
      const blob = await api.postForBlob('/spray-reports/anf-export', req)
      const filename = `anf-export-${req.from}_${req.to}.pdf`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      return { filename, byte_size: blob.size }
    },
  })
}

export function useDamageClaims() {
  return useQuery({
    queryKey: keys.damageClaims,
    queryFn: () => api.get<{ items: DamageClaim[] }>('/damage-claims'),
  })
}

export function useDamageClaim(id: string) {
  return useQuery({
    queryKey: keys.damageClaim(id),
    queryFn: () => api.get<{ claim: DamageClaim }>(`/damage-claims/${id}`),
  })
}

export function useSignUpload() {
  return useMutation({
    mutationFn: (req: UploadSignRequest) =>
      api.post<SignedUploadResponse>('/uploads/sign', req),
  })
}

// useInspectDamageClaim is the inspector action that confirms on-site visit:
// updates status → under_review, generates a PDF, emails it to the primărie,
// and appends a damage.inspected ledger event.
export function useInspectDamageClaim(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<{
      status: string
      ledger_hash: string
      email_sent: boolean
      pdf_generated: boolean
    }>(`/damage-claims/${id}/inspect`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['damage-claims'] })
      qc.invalidateQueries({ queryKey: ['events'] })
    },
  })
}

export function useCreateDamageClaim() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: DamageClaimCreate) =>
      api.post<{ claim: DamageClaim; ledger_hash: string }>('/damage-claims', input),
    onSuccess: () => {
      // Bare prefix matches every variant under ['damage-claims', ...].
      qc.invalidateQueries({ queryKey: ['damage-claims'] })
    },
  })
}

// useVerifyLedger hits GET /events/verify and returns the chain-integrity
// result. Wired into LedgerChip's "Verifică" button so any chip can self-verify
// the full chain on click.
export interface LedgerVerifyResult {
  valid: boolean
  total_events: number
  last_hash: string
  checked_at: string
  error?: string
}

export function useVerifyLedger() {
  return useMutation({
    mutationFn: () => api.get<LedgerVerifyResult>('/events/verify'),
  })
}

// useLedgerEvents lists ledger events with optional filters. Used by the
// /inspector/registru-oficial page. The backend defaults limit to 50 — we
// override to 100 here so a single screen shows more chain history.
export interface LedgerEventsFilter {
  type?: string
  actor?: string
  limit?: number
  offset?: number
}

// useDownloadAuditReport fetches GET /events/audit-report as application/pdf
// and triggers a browser download. Inspector-only on the backend.
export function useDownloadAuditReport() {
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/v1'}/events/audit-report`,
        { credentials: 'include' },
      )
      if (!res.ok) throw new Error(`Descărcare eșuată (HTTP ${res.status})`)
      const blob = await res.blob()
      const filename = `registru-oficial-${new Date().toISOString().slice(0, 16).replace(/[:T-]/g, '')}.pdf`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    },
  })
}

export function useLedgerEvents(filter: LedgerEventsFilter = {}) {
  const params = new URLSearchParams()
  if (filter.type) params.set('type', filter.type)
  if (filter.actor) params.set('actor', filter.actor)
  params.set('limit', String(filter.limit ?? 100))
  if (filter.offset) params.set('offset', String(filter.offset))
  const qs = params.toString()
  return useQuery({
    queryKey: ['events', filter] as const,
    queryFn: () => api.get<{ events: LedgerEvent[] }>(`/events?${qs}`),
  })
}

export function useConfirmAlert() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'move_hives' | 'seal_in_place' }) =>
      api.post<{ alert: AlertView; ledger_hash: string }>(`/alerts/${id}/confirm`, { action }),
    onSuccess: () => {
      // Use bare prefix so partial-match invalidates every variant:
      // ['alerts', 'active'], ['alerts', 'all'], ['alerts', <id>].
      // keys.alerts() would resolve to ['alerts', undefined] which does NOT
      // match those subset keys in TanStack v5.
      qc.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}
