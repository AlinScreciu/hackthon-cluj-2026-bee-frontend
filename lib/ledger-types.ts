// Shared metadata for ledger event types. Used by both the per-entity
// timeline (ApiaryHistoryPanel) and the global registru page.

import {
  CheckCircle, Pencil, Bell, FileText, Mail, AlertOctagon,
  AlertTriangle, Layers, XCircle, ShieldCheck, Circle, type LucideIcon,
} from 'lucide-react'

export const LEDGER_TYPE_ICON: Record<string, LucideIcon> = {
  'apiary.registered': CheckCircle,
  'apiary.updated': Pencil,
  'alert.dispatched': Bell,
  'alert.urgent': AlertTriangle,
  'alert.confirmed': CheckCircle,
  'spray.created': Layers,
  'spray.cancelled': XCircle,
  'pdf.generated': FileText,
  'email.sent': Mail,
  'damage.filed': AlertOctagon,
  'damage.inspected': ShieldCheck,
}

export const LEDGER_TYPE_LABEL: Record<string, string> = {
  'apiary.registered': 'Stupină înregistrată',
  'apiary.updated': 'Stupină actualizată',
  'alert.dispatched': 'Alertă trimisă',
  'alert.urgent': 'Alertă urgentă',
  'alert.confirmed': 'Alertă confirmată',
  'spray.created': 'Stropire anunțată',
  'spray.cancelled': 'Stropire anulată',
  'pdf.generated': 'PDF oficial generat',
  'email.sent': 'Email trimis primărie',
  'damage.filed': 'Pagubă depusă',
  'damage.inspected': 'Pagubă inspectată',
}

export const LEDGER_TYPE_TINT: Record<string, { bg: string; fg: string }> = {
  'alert.urgent': { bg: 'bg-alert/10', fg: 'text-alert' },
  'damage.filed': { bg: 'bg-alert/10', fg: 'text-alert' },
  'damage.inspected': { bg: 'bg-purple/10', fg: 'text-purple' },
  'spray.cancelled': { bg: 'bg-ink-muted/10', fg: 'text-ink-muted' },
  'alert.confirmed': { bg: 'bg-safe/10', fg: 'text-safe' },
}

export const FALLBACK_ICON = Circle

export function ledgerTypeLabel(type: string): string {
  return LEDGER_TYPE_LABEL[type] ?? type
}

export function ledgerTypeIcon(type: string): LucideIcon {
  return LEDGER_TYPE_ICON[type] ?? FALLBACK_ICON
}

export function ledgerTypeTint(type: string): { bg: string; fg: string } {
  return LEDGER_TYPE_TINT[type] ?? { bg: 'bg-hair-soft', fg: 'text-purple' }
}

// Ordered list of types we expose in the filter chips on the registru page.
export const LEDGER_FILTER_TYPES: string[] = [
  'spray.created',
  'alert.dispatched',
  'alert.confirmed',
  'damage.filed',
  'damage.inspected',
  'pdf.generated',
  'email.sent',
  'apiary.registered',
  'spray.cancelled',
]
