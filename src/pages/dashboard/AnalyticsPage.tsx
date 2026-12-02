"use client"

import * as React from "react"
import { useAppStore } from "@/store"
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard"
import { FolderOpenIcon, DownloadSimpleIcon, FileTextIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Dropdown } from "@/components/ui/dropdown"
import { isCustomerRole } from "@/lib/permissions"
import { useSearchParams } from "@/lib/router-compat"
import {
  initialReportScoresLocked,
  latestReleasedReport,
  useReleasedReports,
} from "@/lib/released-reports"

export default function GlobalAnalyticsPage() {
  const { projects, fetchProjects, fetchWidgets, fetchTemplates, isLoadingProjects, currentUser } = useAppStore()
  const searchParams = useSearchParams()
  const requestedProjectId = searchParams.get("project") || ""
  const requestedCycleId = searchParams.get("cycle") || ""
  const [selectedProjectId, setSelectedProjectId] = React.useState("")
  const [selectedCycleId, setSelectedCycleId] = React.useState("")
  const isCustomer = isCustomerRole(currentUser?.role)
  const { byProject, ready: reportsReady } = useReleasedReports(projects.map((project) => project.id))

  const releasedProjects = React.useMemo(
    () => projects.filter((project) => (byProject[project.id] || []).length > 0),
    [projects, byProject],
  )
  const reports = byProject[selectedProjectId] || []
  const selectedReport =
    reports.find((report) => report.cycleId === selectedCycleId) || latestReleasedReport(reports)
  const selectedProject = releasedProjects.find((project) => project.id === selectedProjectId) as any
  const scoresLocked = initialReportScoresLocked(selectedProject, selectedReport, isCustomer)
  const waiting = isLoadingProjects || !reportsReady

  React.useEffect(() => {
    fetchProjects()
    fetchWidgets()
    fetchTemplates()
  }, [fetchProjects, fetchWidgets, fetchTemplates])

  React.useEffect(() => {
    if (waiting) return
    if (releasedProjects.length === 0) {
      if (selectedProjectId) setSelectedProjectId("")
      return
    }
    const currentOk = releasedProjects.some((project) => project.id === selectedProjectId)
    if (currentOk) return
    const requestedOk = releasedProjects.some((project) => project.id === requestedProjectId)
    setSelectedProjectId(requestedOk ? requestedProjectId : releasedProjects[0].id)
  }, [waiting, releasedProjects, selectedProjectId, requestedProjectId])

  React.useEffect(() => {
    if (!selectedProjectId) {
      if (selectedCycleId) setSelectedCycleId("")
      return
    }
    const options = byProject[selectedProjectId] || []
    if (options.length === 0) return
    if (options.some((report) => report.cycleId === selectedCycleId)) return
    const requested = options.find((report) => report.cycleId === requestedCycleId)
    setSelectedCycleId((requested || options[options.length - 1]).cycleId)
  }, [selectedProjectId, byProject, selectedCycleId, requestedCycleId])

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-500">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {isCustomer ? "My Dashboard" : "Global Dashboard"}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {isCustomer
              ? "Choose one of your projects and a released report."
              : "Choose a project and a released report."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch gap-3 w-full xl:max-w-3xl xl:ml-auto">
          <Dropdown
            fullWidth
            size="md"
            className="flex-1 min-w-0"
            value={selectedProjectId}
            onChange={(value) => {
              setSelectedProjectId(value)
              setSelectedCycleId("")
            }}
            disabled={waiting || releasedProjects.length === 0}
            placeholder={
              waiting
                ? "Loading reports..."
                : releasedProjects.length === 0
                  ? "No released reports"
                  : "Select a project..."
            }
            icon={<FolderOpenIcon weight="duotone" className="h-4 w-4" />}
            options={releasedProjects.map((project) => ({
              value: project.id,
              label: project.name,
            }))}
            menuClassName="max-h-80"
            buttonClassName="py-2.5 text-sm rounded-xl"
          />
          <Dropdown
            fullWidth
            size="md"
            className="sm:w-52"
            value={selectedReport?.cycleId || ""}
            onChange={setSelectedCycleId}
            disabled={waiting || reports.length === 0}
            placeholder={waiting ? "Loading reports..." : "Select a report..."}
            title="Report"
            icon={<FileTextIcon weight="duotone" className="h-4 w-4" />}
            options={reports.map((report) => ({
              value: report.cycleId,
              label: report.label,
            }))}
            buttonClassName="py-2.5 text-sm rounded-xl"
          />
          <Button variant="outline" className="gap-2 shrink-0 rounded-xl h-[42px] border-border shadow-sm bg-background">
            <DownloadSimpleIcon weight="bold" className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {waiting ? (
        <div className="bg-surface rounded-2xl border border-border p-8 shadow-sm animate-pulse space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 rounded-md" />
              <div className="h-4 w-32 bg-slate-100 rounded-md" />
            </div>
            <div className="h-10 w-24 bg-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(n => (
              <div key={n} className="h-28 bg-slate-100 rounded-xl" />
            ))}
          </div>
        </div>
      ) : selectedProjectId && scoresLocked ? (
        <div className="flex items-center justify-center p-12 bg-surface/50 border border-dashed rounded-2xl">
          <p className="text-muted-foreground text-center max-w-md">
            Scores for the Initial report will be available once the second installment is received.
          </p>
        </div>
      ) : selectedProjectId && selectedReport ? (
        <AnalyticsDashboard projectId={selectedProjectId} report={selectedReport} />
      ) : (
        <div className="flex items-center justify-center p-12 bg-surface/50 border border-dashed rounded-2xl">
          <p className="text-muted-foreground">
            {releasedProjects.length === 0
              ? "No released reports yet. Release a scorecard to view its dashboard."
              : "Please select a project to view its dashboard."}
          </p>
        </div>
      )}
    </div>
  )
}
