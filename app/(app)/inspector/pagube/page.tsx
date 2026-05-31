'use client'
import Link from 'next/link'
import { useDamageClaims, useInspectorMapData } from '@/lib/api/queries'
import { Spinner } from '@/components/feedback/Spinner'
import { BeeLogo } from '@/components/ui/BeeLogo'
import { StatusBadge } from '@/components/ui/Badge'
import { formatDate } from '@/lib/format'
import { AlertTriangle, Layers, ChevronRight, Image as ImageIcon } from 'lucide-react'

const STATUS_LABEL: Record<string, string> = {
  filed: 'Depusă',
  under_review: 'În analiză',
  accepted: 'Acceptată',
  rejected: 'Respinsă',
}

const STATUS_COLORS: Record<string, string> = {
  filed: 'scheduled',
  under_review: 'warning',
  accepted: 'safe',
  rejected: 'danger',
}

export default function PagubePage() {
  const { data, isLoading } = useDamageClaims()
  const { data: mapData } = useInspectorMapData()
  const claims = data?.items ?? []
  const apiaryNameById = new Map(mapData?.apiaries.map(a => [a.id, a.name]) ?? [])

  return (
    <div className="px-4 md:px-6 lg:px-8 py-5">
      <h1 className="text-xl font-bold text-ink mb-5">Cereri de pagubă</h1>

      {isLoading ? (
        <Spinner size="md" className="py-8 mx-auto" />
      ) : claims.length === 0 ? (
        <div className="text-center py-12">
          <BeeLogo size={56} aria-hidden className="mx-auto mb-4 opacity-60" />
          <p className="text-ink-muted">Nicio cerere depusă momentan.</p>
        </div>
      ) : (
        <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0" role="list">
          {claims.map(claim => {
            const apiaryName = apiaryNameById.get(claim.apiary_id) ?? 'Stupină'
            const photoCount = claim.photos.length
            return (
              <li key={claim.id} role="listitem">
                <Link
                  href={`/inspector/pagube/${claim.id}`}
                  className="block bg-white rounded-[16px] p-4 border border-hair-soft hover:shadow-sm hover:border-purple/30 transition-all"
                  aria-label={`Detalii pagubă: ${apiaryName}, ${claim.hive_loss_count} stupi`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-start gap-2.5 flex-1 min-w-0">
                      <div
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: 'rgba(220,38,38,0.10)' }}
                      >
                        <AlertTriangle size={16} className="text-alert" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink text-[14px] leading-snug line-clamp-2">
                          {claim.description}
                        </p>
                        <p className="text-[12px] text-ink-muted mt-0.5">
                          {apiaryName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge
                        status={STATUS_COLORS[claim.status] as 'safe' | 'warning' | 'danger' | 'scheduled'}
                        label={STATUS_LABEL[claim.status] ?? claim.status}
                      />
                      <ChevronRight size={16} className="text-ink-muted" aria-hidden />
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="bg-hair-soft rounded-xl p-2.5">
                      <p className="text-[10px] text-ink-muted uppercase tracking-[0.04em]">Familii</p>
                      <p className="font-bold text-alert text-[16px] mt-0.5">{claim.hive_loss_count}</p>
                    </div>
                    <div className="bg-hair-soft rounded-xl p-2.5">
                      <p className="text-[10px] text-ink-muted uppercase tracking-[0.04em]">Depusă</p>
                      <p className="font-semibold text-ink text-[13px] mt-0.5">{formatDate(claim.created_at)}</p>
                    </div>
                    <div className="bg-hair-soft rounded-xl p-2.5 inline-flex items-center gap-1.5">
                      <ImageIcon size={12} className="text-ink-muted" aria-hidden />
                      <p className="font-semibold text-ink text-[13px]">{photoCount} {photoCount === 1 ? 'foto' : 'foto'}</p>
                    </div>
                  </div>

                  {claim.related_spray_id && (
                    <div className="flex items-center gap-1.5">
                      <Layers size={12} className="text-ink-muted shrink-0" aria-hidden />
                      <p className="text-[11.5px] text-ink-muted">
                        Legată de o stropire raportată
                      </p>
                    </div>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
