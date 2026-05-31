'use client'
import { use, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  useDamageClaim, useInspectorMapData, useFarmers, useSprayReport,
  useLedgerEvents, useInspectDamageClaim,
} from '@/lib/api/queries'
import { ledgerTypeIcon, ledgerTypeTint } from '@/lib/ledger-types'
import { Spinner } from '@/components/feedback/Spinner'
import { formatDateTime } from '@/lib/format'
import {
  ArrowLeft, MapPin, Phone, Mail, Layers, AlertOctagon, Loader2,
  CheckCircle, Send, Image as ImageIcon, ShieldCheck,
} from 'lucide-react'

const STATUS_LABEL: Record<string, string> = {
  filed: 'Depusă',
  under_review: 'În analiză',
  accepted: 'Acceptată',
  rejected: 'Respinsă',
}
const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  filed:        { bg: 'rgba(238,167,39,0.15)', fg: '#92400E' },
  under_review: { bg: 'rgba(133,72,157,0.12)', fg: '#5B2C82' },
  accepted:     { bg: 'rgba(22,163,74,0.12)',  fg: '#15803D' },
  rejected:     { bg: 'rgba(220,38,38,0.12)',  fg: '#991B1B' },
}

export default function PagubaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [lightbox, setLightbox] = useState<string | null>(null)

  const { data, isLoading, error } = useDamageClaim(id)
  const { data: mapData } = useInspectorMapData()
  const { data: farmersData } = useFarmers()
  const inspect = useInspectDamageClaim(id)

  const claim = data?.claim

  const relatedSprayQuery = useSprayReport(claim?.related_spray_id ?? '')
  const relatedSpray = claim?.related_spray_id ? relatedSprayQuery.data?.spray_report : undefined

  const apiary = useMemo(() => {
    if (!claim || !mapData) return undefined
    return mapData.apiaries.find(a => a.id === claim.apiary_id)
  }, [claim, mapData])

  const beekeeperName = apiary?.owner_name ?? 'Apicultor'
  const farmerName = useMemo(() => {
    if (!relatedSpray || !farmersData) return undefined
    return farmersData.items.find(f => f.id === relatedSpray.farmer_id)?.full_name
  }, [relatedSpray, farmersData])

  // Pull ledger events related to this claim by scanning recent events client-side.
  const { data: eventsData } = useLedgerEvents({ limit: 500 })
  const claimEvents = useMemo(() => {
    if (!eventsData || !claim) return []
    return eventsData.events.filter(e => {
      const p = e.payload as Record<string, unknown>
      return p.claim_id === claim.id || p.damage_id === claim.id
    }).sort((a, b) => a.created_at.localeCompare(b.created_at))
  }, [eventsData, claim])

  if (isLoading) {
    return <Spinner size="lg" className="py-12 mx-auto" />
  }
  if (error || !claim) {
    return (
      <div className="px-4 md:px-6 lg:px-8 py-5">
        <Link href="/inspector/pagube" className="inline-flex items-center gap-1.5 text-sm text-purple mb-4">
          <ArrowLeft size={14} /> Înapoi la pagube
        </Link>
        <p className="text-ink-muted">Reclamația nu a fost găsită.</p>
      </div>
    )
  }

  const statusStyle = STATUS_STYLE[claim.status] ?? STATUS_STYLE.filed
  const canInspect = claim.status === 'filed'

  async function handleInspect() {
    try {
      await inspect.mutateAsync()
    } catch (e) {
      console.error('inspect failed', e)
    }
  }

  return (
    <div className="px-4 md:px-6 lg:px-8 py-5 space-y-5 max-w-4xl">
      <Link href="/inspector/pagube" className="inline-flex items-center gap-1.5 text-sm text-purple hover:text-purple-soft">
        <ArrowLeft size={14} /> Înapoi la pagube
      </Link>

      {/* Header */}
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-1">
          Pagubă raportată
        </p>
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 className="text-[22px] font-bold text-ink tracking-[-0.02em] leading-tight">
            {apiary?.name ?? 'Stupină'}
          </h1>
          <span
            className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold"
            style={{ background: statusStyle.bg, color: statusStyle.fg }}
          >
            {STATUS_LABEL[claim.status] ?? claim.status}
          </span>
        </div>
        <p className="text-sm text-ink-muted mt-0.5">
          Depusă de {beekeeperName} la {formatDateTime(claim.created_at)}
        </p>
      </header>

      {/* Inspection action banner */}
      {canInspect && (
        <section className="rounded-2xl border border-purple/30 bg-purple/5 p-4 flex items-start gap-3 flex-wrap">
          <ShieldCheck size={26} className="text-purple shrink-0 mt-0.5" />
          <div className="flex-1 min-w-[180px]">
            <p className="font-semibold text-ink text-[14px]">
              Inspecție pe teren neîncepută
            </p>
            <p className="text-[12.5px] text-ink-muted mt-0.5 max-w-xl">
              Confirmați că ați vizitat stupina și ați constatat dauna.
              La apăsarea butonului: statusul devine „În analiză", se generează
              un raport PDF oficial și se trimite automat un email către primărie.
            </p>
          </div>
          <button
            type="button"
            onClick={handleInspect}
            disabled={inspect.isPending}
            className="h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-purple text-white text-[13px] font-semibold hover:bg-purple-soft transition-colors disabled:opacity-50"
          >
            {inspect.isPending
              ? <Loader2 size={14} className="animate-spin" />
              : <CheckCircle size={14} />}
            {inspect.isPending ? 'Se procesează…' : 'Marchează ca inspectat'}
          </button>
        </section>
      )}

      {inspect.isSuccess && (
        <section className="rounded-2xl border border-safe/30 bg-safe/8 p-4 flex items-start gap-3">
          <CheckCircle size={22} className="text-safe shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-safe text-[14px]">
              Inspecție înregistrată
            </p>
            <p className="text-[12.5px] text-ink-muted mt-0.5">
              Sesizarea a fost transmisă către primărie cu raport PDF atașat.
              Statusul reclamației este acum „În analiză".
            </p>
          </div>
        </section>
      )}

      {inspect.isError && (
        <section className="rounded-2xl border border-alert/30 bg-alert/8 p-4 text-[13px] text-alert">
          Procesarea inspecției a eșuat. Încercați din nou.
        </section>
      )}

      {/* Photos */}
      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-3 inline-flex items-center gap-1.5">
          <ImageIcon size={12} /> Fotografii ({claim.photos.length})
        </h2>
        {claim.photos.length === 0 ? (
          <p className="text-sm text-ink-muted py-4 text-center bg-white rounded-2xl border border-hair-soft">
            Nicio fotografie atașată.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {claim.photos.map((url, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightbox(url)}
                className="relative aspect-[4/3] rounded-xl overflow-hidden border border-hair-soft bg-hair-soft hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-purple"
                aria-label={`Vezi fotografia ${idx + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Fotografie pagubă ${idx + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Details grid */}
      <section className="grid sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-hair-soft">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-2">
            Apicultor
          </p>
          <p className="font-semibold text-ink text-[14px]">{beekeeperName}</p>
          {apiary && (
            <p className="text-[12.5px] text-ink-muted mt-1 flex items-center gap-1">
              <MapPin size={12} /> {apiary.lat.toFixed(4)}, {apiary.lng.toFixed(4)}
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-4 border border-hair-soft">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-2">
            Pagube constatate
          </p>
          <p className="text-[26px] font-bold text-alert leading-none">{claim.hive_loss_count}</p>
          <p className="text-[12.5px] text-ink-muted mt-1">stupi afectați</p>
        </div>
      </section>

      {/* Description */}
      <section className="bg-white rounded-2xl p-4 border border-hair-soft">
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-2">
          Descrierea apicultorului
        </p>
        <p className="text-[14px] text-ink leading-relaxed">{claim.description}</p>
        <p className="text-[12px] text-ink-muted mt-3 flex items-center gap-1">
          <MapPin size={12} /> Coordonate GPS: {claim.gps_lat.toFixed(5)}, {claim.gps_lng.toFixed(5)}
        </p>
      </section>

      {/* Related spray */}
      {relatedSpray && (
        <section className="bg-white rounded-2xl p-4 border border-hair-soft">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-2 inline-flex items-center gap-1.5">
            <Layers size={12} /> Stropire suspectată
          </p>
          <p className="font-semibold text-ink text-[14px]">{relatedSpray.substance}</p>
          <p className="text-[12.5px] text-ink-muted mt-0.5">
            {formatDateTime(relatedSpray.scheduled_at)} · {relatedSpray.surface_ha} ha · toxicitate {relatedSpray.toxicity}
          </p>
          {farmerName && (
            <p className="text-[12.5px] text-ink mt-1">
              Fermier: <span className="font-semibold">{farmerName}</span>
            </p>
          )}
          <Link
            href={`/inspector/fermieri/${relatedSpray.farmer_id}`}
            className="inline-flex items-center gap-1 text-purple text-[12px] font-semibold mt-2 hover:text-purple-soft"
          >
            Vezi dosarul fermierului →
          </Link>
        </section>
      )}

      {/* Ledger trail for this claim */}
      {claimEvents.length > 0 && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-3">
            Istoric oficial pentru această pagubă
          </h2>
          <ul role="list" className="space-y-2">
            {claimEvents.map(e => {
              const Icon = ledgerTypeIcon(e.type)
              const tint = ledgerTypeTint(e.type)
              return (
                <li key={e.id} role="listitem">
                  <div className="bg-white rounded-xl border border-hair-soft p-3 flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tint.bg}`}>
                      <Icon size={14} className={tint.fg} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-ink text-[13.5px]">
                        {e.type === 'damage.filed' ? 'Pagubă depusă' :
                         e.type === 'damage.inspected' ? 'Inspecție confirmată — sesizare trimisă primăriei' :
                         e.type}
                      </p>
                      <p className="text-[11.5px] text-ink-muted mt-0.5">{formatDateTime(e.created_at)}</p>
                    </div>
                    <span className="text-[10.5px] font-mono text-ink-soft bg-hair-soft px-2 py-0.5 rounded" title={e.hash}>
                      #{e.hash.slice(0, 8)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vizualizare fotografie"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 cursor-zoom-out"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="Fotografie pagubă (mărit)" className="max-w-full max-h-full rounded-lg" />
        </div>
      )}
    </div>
  )
}
