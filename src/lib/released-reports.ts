import * as React from "react"
import { apiClient } from "@/lib/api"

export type ReleasedReport = {
  cycleId: string
  sequence: number
  label: string
  active: boolean
  frozen: boolean
}

type CycleSlot = {
  sequence?: number
  label?: string
  active?: boolean
  cycle?: {
    id?: string
    status?: string
    frozen?: boolean
    label?: string
    sequence?: number
  } | null
}

/** Released reports only. A later update that is still open stays out of this list. */
export function releasedReportsFromSlots(slots: CycleSlot[] | null | undefined): ReleasedReport[] {
  if (!Array.isArray(slots)) return []
  const reports: ReleasedReport[] = []
  for (const slot of slots) {
    const cycle = slot?.cycle
    if (!cycle?.id) continue
    if (String(cycle.status || "").toUpperCase() !== "PUBLISHED") continue
    const sequence = Number(slot.sequence ?? cycle.sequence ?? 0)
    reports.push({
      cycleId: String(cycle.id),
      sequence,
      label: String(slot.label || cycle.label || (sequence <= 0 ? "Initial" : `Subsequent Report ${sequence}`)),
      active: Boolean(slot.active),
      frozen: Boolean(cycle.frozen),
    })
  }
  reports.sort((a, b) => a.sequence - b.sequence)
  return reports
}

export function latestReleasedReport(reports: ReleasedReport[]): ReleasedReport | null {
  return reports.length > 0 ? reports[reports.length - 1] : null
}

/** The second installment holds the Initial report. Later updates are paid before they open. */
export function initialReportScoresLocked(
  project: { reportsLocked?: boolean } | null | undefined,
  report: ReleasedReport | null | undefined,
  isCustomer: boolean,
): boolean {
  return Boolean(isCustomer && project?.reportsLocked && report && report.sequence === 0)
}

export function useReleasedReports(projectIds: string[]) {
  const key = [...projectIds].filter(Boolean).sort().join("|")
  const [byProject, setByProject] = React.useState<Record<string, ReleasedReport[]>>({})
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    const ids = key ? key.split("|") : []
    let cancelled = false
    setReady(false)
    if (ids.length === 0) {
      setByProject({})
      setReady(true)
      return
    }
    Promise.all(
      ids.map(async (id) => {
        const res = await apiClient.getProjectCycles(id)
        return [id, releasedReportsFromSlots(res?.slots)] as const
      }),
    )
      .then((pairs) => {
        if (cancelled) return
        const next: Record<string, ReleasedReport[]> = {}
        for (const [id, reports] of pairs) next[id] = reports
        setByProject(next)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [key])

  return { byProject, ready }
}
