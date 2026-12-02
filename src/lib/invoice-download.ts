import { toast } from "@/components/ui/toast"
import { apiClient } from "@/lib/api"

/**
 * Downloads a paid invoice PDF. Each recorded payment (installment) has its own invoice:
 * pass `attemptId` for a specific payment, or omit it for the latest one.
 */
export async function downloadPaidInvoicePdf(
  orderId: string,
  orderNumber?: string | null,
  attemptId?: string | null,
) {
  const id = String(orderId || "").trim()
  if (!id) {
    toast.error("Invoice is missing order details. Refresh and try again.")
    return
  }

  const result = await apiClient.downloadPaidInvoice(id, attemptId)
  if (!result.success || !result.blob) {
    toast.error(result.message || "Could not download invoice PDF.")
    return
  }

  const url = URL.createObjectURL(result.blob)
  const a = document.createElement("a")
  a.href = url
  a.download = result.filename || `Invoice-${orderNumber || id}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  toast.success("Invoice PDF downloaded.")
}
