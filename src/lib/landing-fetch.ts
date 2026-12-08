/**
 * Resilient GET for the public landing-page APIs.
 *
 *  1. Merges identical concurrent GETs into one network request.
 *  2. On 429, waits for `Retry-After` (capped) and retries ONCE.
 *  3. Always returns the live network response (no localStorage cache).
 *
 * Returns a standard `Response`, so call sites keep their existing parsing code.
 * Per-caller AbortSignals are honored without cancelling the shared request.
 */

const DEFAULT_RETRY_MS = 1_500
const MAX_RETRY_MS = 3_000
const LEGACY_STALE_PREFIX = "rose:landing:v1:"

interface Settled {
  status: number
  body: string
  contentType: string
}

const inflight = new Map<string, Promise<Settled>>()

/** One-time cleanup of older landing stale-cache keys. */
function clearLegacyLandingCache() {
  if (typeof window === "undefined") return
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(LEGACY_STALE_PREFIX)) keys.push(key)
    }
    for (const key of keys) localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

clearLegacyLandingCache()

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError")
}

function retryDelayMs(res: Response): number {
  const header = Number(res.headers.get("Retry-After"))
  const ms = Number.isFinite(header) && header > 0 ? header * 1000 : DEFAULT_RETRY_MS
  return Math.min(ms, MAX_RETRY_MS)
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

async function request(url: string): Promise<Settled> {
  let lastFailure: Settled | null = null

  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response
    try {
      res = await fetch(url, { cache: "no-store" })
    } catch (err) {
      throw err
    }

    const body = await res.text()
    const contentType = res.headers.get("Content-Type") || "application/json"

    if (res.ok) {
      return { status: res.status, body, contentType }
    }

    lastFailure = { status: res.status, body, contentType }
    if (res.status === 429 && attempt === 0) {
      await sleep(retryDelayMs(res))
      continue
    }
    break
  }

  return lastFailure as Settled
}

export async function landingFetch(url: string, init: { signal?: AbortSignal } = {}): Promise<Response> {
  const { signal } = init
  if (signal?.aborted) throw abortError()

  let pending = inflight.get(url)
  if (!pending) {
    pending = request(url).finally(() => {
      inflight.delete(url)
    })
    inflight.set(url, pending)
  }

  const settled = await new Promise<Settled>((resolve, reject) => {
    const onAbort = () => reject(abortError())
    signal?.addEventListener("abort", onAbort, { once: true })
    pending!.then(
      (value) => {
        signal?.removeEventListener("abort", onAbort)
        resolve(value)
      },
      (error) => {
        signal?.removeEventListener("abort", onAbort)
        reject(error)
      },
    )
  })

  const bodyless = settled.status === 204 || settled.status === 205 || settled.status === 304
  return new Response(bodyless ? null : settled.body, {
    status: settled.status,
    headers: { "Content-Type": settled.contentType },
  })
}
