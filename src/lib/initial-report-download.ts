import { toast } from "@/components/ui/toast"
import { apiClient } from "@/lib/api"

/**
 * Downloads the initial scorecard PDF through the API so the browser saves the file
 * (same behaviour as the Top & Lowest Performing download) instead of opening a storage link.
 */
export async function downloadInitialReportPdf(projectId: string, fallbackName?: string | null, cycleId?: string | null) {
  const id = String(projectId || "").trim()
  if (!id) {
    toast.error("Project is missing. Refresh and try again.")
    return
  }

  const result = await apiClient.downloadInitialReportPdf(id, cycleId)
  if (!result.success || !result.blob) {
    toast.error(result.message || "Could not download initial scorecard PDF.")
    return
  }

  const url = URL.createObjectURL(result.blob)
  const a = document.createElement("a")
  a.href = url
  a.download = result.filename || fallbackName || "Initial-Scorecard-Report.pdf"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  toast.success("Initial scorecard PDF downloaded.")
}

/** Same save-to-device download for the admin-uploaded Prosperity Builder Scorecard® PDF. */
export async function downloadDetailedReportPdf(projectId: string, fallbackName?: string | null, cycleId?: string | null) {
  const id = String(projectId || "").trim()
  if (!id) {
    toast.error("Project is missing. Refresh and try again.")
    return
  }

  const result = await apiClient.downloadDetailedReportPdf(id, cycleId)
  if (!result.success || !result.blob) {
    toast.error(result.message || "Could not download Prosperity Builder Scorecard® PDF.")
    return
  }

  const url = URL.createObjectURL(result.blob)
  const a = document.createElement("a")
  a.href = url
  a.download = result.filename || fallbackName || "Certified-Report.pdf"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  toast.success("Detailed scorecard PDF downloaded.")
}
