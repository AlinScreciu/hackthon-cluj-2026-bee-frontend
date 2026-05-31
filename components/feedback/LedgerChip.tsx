'use client'
import { useState } from 'react'
import { Link, Check, X, AlertTriangle, Loader2 } from 'lucide-react'
import { useVerifyLedger, type LedgerVerifyResult } from '@/lib/api/queries'

interface LedgerChipProps {
  hash: string
  // Optional override — when provided, replaces the built-in /events/verify
  // call. The default behavior verifies the full chain on click.
  onVerify?: () => void
}

type VerifyState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'valid'; result: LedgerVerifyResult }
  | { kind: 'invalid'; result: LedgerVerifyResult }
  | { kind: 'error'; message: string }

export function LedgerChip({ hash, onVerify }: LedgerChipProps) {
  const verify = useVerifyLedger()
  const [state, setState] = useState<VerifyState>({ kind: 'idle' })

  async function handleVerify() {
    if (onVerify) {
      onVerify()
      return
    }
    setState({ kind: 'loading' })
    try {
      const result = await verify.mutateAsync()
      setState({ kind: result.valid ? 'valid' : 'invalid', result })
    } catch (err) {
      setState({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Verificare eșuată',
      })
    }
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-hair-soft border border-hair text-xs text-ink-soft">
      <Link size={12} className="shrink-0" />
      <span className="font-sans font-semibold shrink-0">Dovadă</span>
      <span className="truncate max-w-[110px] font-mono" title={hash}>
        #{hash}
      </span>

      {state.kind === 'idle' && (
        <button
          onClick={handleVerify}
          className="ml-1 text-purple hover:text-purple-soft font-sans font-medium text-xs"
          aria-label="Verifică integritatea înregistrării"
        >
          Verifică
        </button>
      )}

      {state.kind === 'loading' && (
        <span
          className="ml-1 inline-flex items-center gap-1 text-ink-muted font-sans font-medium text-xs"
          role="status"
          aria-live="polite"
        >
          <Loader2 size={12} className="animate-spin" aria-hidden />
          Se verifică…
        </span>
      )}

      {state.kind === 'valid' && (
        <span
          className="ml-1 inline-flex items-center gap-1 text-safe font-sans font-semibold text-xs"
          role="status"
          aria-live="polite"
          title={`${state.result.total_events} evenimente verificate`}
        >
          <Check size={12} aria-hidden />
          Lanț integru
        </span>
      )}

      {state.kind === 'invalid' && (
        <span
          className="ml-1 inline-flex items-center gap-1 text-alert font-sans font-semibold text-xs"
          role="status"
          aria-live="polite"
          title={state.result.error ?? 'Lanțul de înregistrări a fost modificat'}
        >
          <X size={12} aria-hidden />
          Lanț compromis
        </span>
      )}

      {state.kind === 'error' && (
        <button
          onClick={handleVerify}
          className="ml-1 inline-flex items-center gap-1 text-honey-deep hover:text-honey font-sans font-medium text-xs"
          aria-label="Reîncearcă verificarea"
          title={state.message}
        >
          <AlertTriangle size={12} aria-hidden />
          Reîncearcă
        </button>
      )}
    </div>
  )
}
