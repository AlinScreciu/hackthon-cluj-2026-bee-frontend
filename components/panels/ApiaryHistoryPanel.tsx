import { formatDateTime } from '@/lib/format'
import type { LedgerEventSummary } from '@/lib/api/types'
import { ledgerTypeIcon, ledgerTypeLabel, ledgerTypeTint } from '@/lib/ledger-types'

interface ApiaryHistoryPanelProps {
  events: LedgerEventSummary[]
}

export function ApiaryHistoryPanel({ events }: ApiaryHistoryPanelProps) {
  return (
    <div className="bg-white rounded-[16px] border border-hair-soft p-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-purple mb-3">
        Istoric oficial
      </p>
      {events.length === 0 ? (
        <p className="text-[13px] text-ink-muted">Niciun eveniment înregistrat încă.</p>
      ) : (
        <ul role="list" className="space-y-3">
          {events.map(e => {
            const Icon = ledgerTypeIcon(e.type)
            const label = ledgerTypeLabel(e.type)
            const shortHash = e.hash.slice(-6)
            const tint = ledgerTypeTint(e.type)
            return (
              <li key={e.hash} role="listitem" className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 mt-0.5 ${tint.bg}`}>
                  <Icon size={14} className={tint.fg} aria-hidden />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-semibold text-ink leading-tight">{label}</p>
                  <p className="text-[12px] text-ink-muted mt-0.5">{formatDateTime(e.created_at)}</p>
                </div>
                <span
                  className="text-[11px] font-mono text-ink-soft bg-hair-soft rounded-[6px] px-2 py-0.5 shrink-0 mt-1"
                  title={e.hash}
                >
                  {shortHash}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
