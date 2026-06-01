'use client'
import { useMemo, useState } from 'react'
import {
  useLedgerEvents, useVerifyLedger, useFarmers, useInspectorMapData,
  useDownloadAuditReport, useMe,
} from '@/lib/api/queries'
import { ledgerTypeIcon, ledgerTypeTint } from '@/lib/ledger-types'
import { Spinner } from '@/components/feedback/Spinner'
import { formatDateTime } from '@/lib/format'
import {
  ShieldCheck, ShieldAlert, ShieldQuestion, Loader2, ChevronDown, ChevronUp,
  Download,
} from 'lucide-react'
import type { LedgerEvent } from '@/lib/api/types'

type VerifyState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'valid'; totalEvents: number; checkedAt: string }
  | { kind: 'invalid'; message: string }
  | { kind: 'error'; message: string }

// Event-category groups: 4 chips total, mapped client-side after fetching.
const CATEGORIES: { key: string; label: string; types: string[] }[] = [
  { key: 'all',     label: 'Toate',     types: [] },
  { key: 'sprays',  label: 'Stropiri',  types: ['spray.created', 'spray.cancelled', 'pdf.generated', 'email.sent'] },
  { key: 'alerts',  label: 'Alerte',    types: ['alert.dispatched', 'alert.confirmed', 'alert.urgent'] },
  { key: 'damages', label: 'Pagube',    types: ['damage.filed', 'damage.inspected'] },
]

// Relative-time formatter — clearer for a regulator scanning a feed than ISO.
function relativeRO(iso: string): string {
  const t = new Date(iso).getTime()
  const diff = Date.now() - t
  const min = Math.round(diff / 60_000)
  if (min < 1) return 'chiar acum'
  if (min < 60) return `acum ${min} ${min === 1 ? 'minut' : 'minute'}`
  const h = Math.round(min / 60)
  if (h < 24) return `acum ${h} ${h === 1 ? 'oră' : 'ore'}`
  const d = Math.round(h / 24)
  if (d < 7) return `acum ${d} ${d === 1 ? 'zi' : 'zile'}`
  return formatDateTime(iso)
}

export default function RegistruOficialPage() {
  const [selectedCat, setSelectedCat] = useState<string>('all')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [verify, setVerify] = useState<VerifyState>({ kind: 'idle' })

  const verifyMut = useVerifyLedger()
  const downloadPDF = useDownloadAuditReport()
  const { data, isLoading, error } = useLedgerEvents({ limit: 200 })
  const { data: farmersData } = useFarmers()
  const { data: mapData } = useInspectorMapData()
  const { data: meData } = useMe()

  // Build lookups so payload UUIDs become human names. Sources: all farmers
  // (/inspector/farmers), every apiary owner (map-data carries owner_name),
  // and the currently-logged-in inspector themselves so damage.inspected
  // events authored by them resolve too.
  const userNameById = useMemo(() => {
    const m = new Map<string, string>()
    farmersData?.items.forEach(f => m.set(f.id, f.full_name))
    mapData?.apiaries.forEach(a => m.set(a.owner_id, a.owner_name))
    if (meData?.user) m.set(meData.user.id, meData.user.full_name)
    return m
  }, [farmersData, mapData, meData])

  const apiaryNameById = useMemo(() => {
    const m = new Map<string, string>()
    mapData?.apiaries.forEach(a => m.set(a.id, a.name))
    return m
  }, [mapData])

  function actorName(id: string | null | undefined): string {
    if (!id) return 'Sistemul'
    return userNameById.get(id) ?? 'Utilizator necunoscut'
  }

  // Plain-language description per event type, using resolved names.
  function describe(e: LedgerEvent): { title: string; subtitle?: string } {
    const p = e.payload as Record<string, unknown>
    const actor = actorName(e.actor_id)
    switch (e.type) {
      case 'spray.created': {
        const subst = String(p.substance ?? 'substanță')
        const tox = String(p.toxicity ?? '')
        return {
          title: `${actor} a anunțat o stropire`,
          subtitle: `${subst}${tox ? ` (${tox})` : ''}`,
        }
      }
      case 'spray.cancelled':
        return { title: `${actor} a anulat o stropire programată` }
      case 'alert.dispatched': {
        const apiary = typeof p.apiary_id === 'string' ? apiaryNameById.get(p.apiary_id) : undefined
        return {
          title: 'Alertă trimisă apicultorilor afectați',
          subtitle: apiary ? `Stupină vizată: ${apiary}` : undefined,
        }
      }
      case 'alert.confirmed': {
        const method = String(p.method ?? 'app')
        const methodRO = method === 'call' ? 'telefon'
          : method === 'sms' ? 'SMS'
            : method === 'app' ? 'aplicație' : method
        return {
          title: `${actor} a confirmat primirea alertei`,
          subtitle: `Prin: ${methodRO}`,
        }
      }
      case 'damage.filed': {
        const apiary = typeof p.apiary_id === 'string' ? apiaryNameById.get(p.apiary_id) : undefined
        const loss = typeof p.hive_loss === 'number' ? p.hive_loss : undefined
        return {
          title: `${actor} a depus o cerere de pagubă`,
          subtitle: [apiary, loss !== undefined ? `${loss} stupi afectați` : null]
            .filter(Boolean).join(' · ') || undefined,
        }
      }
      case 'damage.inspected': {
        const apiary = typeof p.apiary_id === 'string' ? apiaryNameById.get(p.apiary_id) : undefined
        return {
          title: `${actor} a inspectat pagubă pe teren`,
          subtitle: apiary ? `Stupină: ${apiary}` : undefined,
        }
      }
      case 'pdf.generated':
        return { title: 'Raport PDF oficial generat pentru primărie' }
      case 'email.sent':
        return { title: 'Email oficial trimis către primărie' }
      case 'apiary.registered': {
        const name = String(p.name ?? 'Stupină nouă')
        return {
          title: `${actor} a înregistrat o stupină`,
          subtitle: name,
        }
      }
      default:
        return { title: e.type }
    }
  }

  async function handleVerify() {
    setVerify({ kind: 'loading' })
    try {
      const result = await verifyMut.mutateAsync()
      if (result.valid) {
        setVerify({ kind: 'valid', totalEvents: result.total_events, checkedAt: result.checked_at })
      } else {
        setVerify({ kind: 'invalid', message: result.error ?? 'Înregistrările au fost modificate retroactiv.' })
      }
    } catch (err) {
      setVerify({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Verificare eșuată',
      })
    }
  }

  const allEvents = data?.events ?? []
  const activeCat = CATEGORIES.find(c => c.key === selectedCat) ?? CATEGORIES[0]
  const events = activeCat.types.length === 0
    ? allEvents
    : allEvents.filter(e => activeCat.types.includes(e.type))

  return (
    <div className="px-4 md:px-6 lg:px-8 py-5 space-y-5 max-w-4xl">
      {/* Header */}
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-1">
          Audit BeeLive
        </p>
        <h1 className="text-[22px] font-bold text-ink tracking-[-0.02em] leading-tight">
          Registru oficial
        </h1>
        <p className="text-sm text-ink-muted mt-1.5 max-w-2xl">
          Toate acțiunile înregistrate în sistem — stropiri anunțate, alerte
          trimise apicultorilor, pagube depuse. Nicio înregistrare nu poate
          fi modificată retroactiv fără ca verificarea de mai jos să o detecteze.
        </p>
      </header>

      {/* Integrity banner — the trust signal */}
      <section
        className={`rounded-2xl border p-4 transition-colors ${
          verify.kind === 'valid'
            ? 'bg-safe/8 border-safe/20'
            : verify.kind === 'invalid'
              ? 'bg-alert/8 border-alert/20'
              : verify.kind === 'error'
                ? 'bg-honey/10 border-honey/30'
                : 'bg-white border-hair-soft'
        }`}
      >
        <div className="flex items-start gap-3 flex-wrap">
          <div className="shrink-0">
            {verify.kind === 'valid' && <ShieldCheck size={28} className="text-safe" />}
            {verify.kind === 'invalid' && <ShieldAlert size={28} className="text-alert" />}
            {verify.kind === 'error' && <ShieldQuestion size={28} className="text-honey-deep" />}
            {(verify.kind === 'idle' || verify.kind === 'loading') && (
              <ShieldQuestion size={28} className="text-purple" />
            )}
          </div>
          <div className="flex-1 min-w-[180px]">
            {verify.kind === 'idle' && (
              <>
                <p className="font-semibold text-ink text-[14px]">
                  Integritate ne-verificată
                </p>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  Apăsați butonul pentru a confirma că toate înregistrările sunt autentice.
                </p>
              </>
            )}
            {verify.kind === 'loading' && (
              <p className="font-semibold text-ink text-[14px] inline-flex items-center gap-2">
                <Loader2 size={14} className="animate-spin" /> Se verifică toate înregistrările…
              </p>
            )}
            {verify.kind === 'valid' && (
              <>
                <p className="font-semibold text-safe text-[14px]">
                  Toate înregistrările sunt autentice
                </p>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  {verify.totalEvents} acțiuni verificate · {formatDateTime(verify.checkedAt)}
                </p>
              </>
            )}
            {verify.kind === 'invalid' && (
              <>
                <p className="font-semibold text-alert text-[14px]">
                  Atenție — modificare retroactivă detectată
                </p>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  {verify.message}
                </p>
              </>
            )}
            {verify.kind === 'error' && (
              <>
                <p className="font-semibold text-honey-deep text-[14px]">
                  Verificare eșuată
                </p>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  {verify.message}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0">
            <button
              type="button"
              onClick={handleVerify}
              disabled={verify.kind === 'loading'}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-purple text-white text-[13px] font-semibold hover:bg-purple-soft transition-colors disabled:opacity-50"
            >
              {verify.kind === 'loading' ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
              {verify.kind === 'idle' ? 'Verifică autenticitatea' : 'Re-verifică'}
            </button>
            <button
              type="button"
              onClick={() => downloadPDF.mutate()}
              disabled={downloadPDF.isPending}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-white border border-purple text-purple text-[13px] font-semibold hover:bg-purple/5 transition-colors disabled:opacity-50"
            >
              {downloadPDF.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {downloadPDF.isPending ? 'Se generează…' : 'Descarcă raport PDF'}
            </button>
          </div>
        </div>
        {downloadPDF.isError && (
          <p className="text-[12px] text-alert mt-2">
            Descărcarea PDF a eșuat. Reîncercați.
          </p>
        )}
      </section>

      {/* Filter chips — 4 groups, plain Romanian, no event-type jargon */}
      <section className="flex flex-wrap gap-1.5">
        {CATEGORIES.map(c => {
          const isActive = selectedCat === c.key
          const count = c.types.length === 0
            ? allEvents.length
            : allEvents.filter(e => c.types.includes(e.type)).length
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelectedCat(c.key)}
              className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                isActive
                  ? 'bg-purple text-white border-purple'
                  : 'bg-white text-ink-soft border-hair hover:bg-hair-soft'
              }`}
            >
              {c.label}
              {!isLoading && (
                <span className={`text-[11px] font-mono ${isActive ? 'text-white/80' : 'text-ink-muted'}`}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </section>

      {/* Events list */}
      <section>
        {isLoading ? (
          <Spinner size="md" className="py-8 mx-auto" />
        ) : error ? (
          <p className="text-sm text-alert py-4 text-center bg-white rounded-2xl border border-alert/20">
            Eroare la încărcarea înregistrărilor.
          </p>
        ) : events.length === 0 ? (
          <p className="text-sm text-ink-muted py-8 text-center bg-white rounded-2xl border border-hair-soft">
            Nicio înregistrare în această categorie.
          </p>
        ) : (
          <ul role="list" className="space-y-2">
            {events.map(e => {
              const Icon = ledgerTypeIcon(e.type)
              const tint = ledgerTypeTint(e.type)
              const { title, subtitle } = describe(e)
              const isOpen = !!expanded[e.id]
              const shortHash = e.hash.slice(0, 12)
              return (
                <li key={e.id} role="listitem">
                  <div className="bg-white rounded-2xl border border-hair-soft overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpanded(prev => ({ ...prev, [e.id]: !prev[e.id] }))}
                      aria-expanded={isOpen}
                      className="w-full flex items-start gap-3 p-3.5 text-left hover:bg-hair-soft/40 transition-colors"
                    >
                      <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5 ${tint.bg}`}>
                        <Icon size={16} className={tint.fg} aria-hidden />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-ink text-[14.5px] leading-snug">
                          {title}
                        </p>
                        {subtitle && (
                          <p className="text-[12.5px] text-ink-muted mt-0.5">{subtitle}</p>
                        )}
                        <p className="text-[11.5px] text-ink-muted mt-1">
                          {relativeRO(e.created_at)}
                        </p>
                      </div>
                      {isOpen
                        ? <ChevronUp size={16} className="text-ink-muted shrink-0 mt-1" />
                        : <ChevronDown size={16} className="text-ink-muted shrink-0 mt-1" />}
                    </button>

                    {isOpen && (
                      <div className="border-t border-hair-soft px-4 py-3 bg-hair-soft/30 text-[12.5px]">
                        <div className="grid sm:grid-cols-[120px_1fr] gap-x-3 gap-y-1.5">
                          <p className="text-ink-muted">Data și ora</p>
                          <p className="text-ink font-medium">{formatDateTime(e.created_at)}</p>

                          <p className="text-ink-muted">Cod oficial</p>
                          <p className="text-ink font-mono text-[11.5px]" title={e.hash}>
                            #{shortHash}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
