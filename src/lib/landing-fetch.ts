/**
 * Resilient GET for the public landing-page APIs.
 *
 * Why: when the server rate-limits (429), is overloaded (5xx) or unreachable, the
 * raw `fetch` callers returned `[]` and the page rendered blank sections.
 *
 * What it does:
 *  1. Merges identical concurrent GETs into one network request (components that
 *     mount together no longer multiply requests against the rate limit).
 *  2. On 429, waits for `Retry-After` (capped) and retries ONCE.
 *  3. If the request still fails (429 / 5xx / network), serves the last good
 *     response for that URL from localStorage, so visitors keep seeing content.
 *  4. Never caches fresh data: a successful request always reflects the server,
 *     so CMS edits show up immediately.
 *
 * Returns a standard `Response`, so call sites keep their existing parsing code.
 * Per-caller AbortSignals are honored without cancelling the shared request.
 */

const STALE_PREFIX = "rose:landing:v1:"
const MAX_STALE_CHARS = 400_000
const DEFAULT_RETRY_MS = 1_500
const MAX_RETRY_MS = 3_000

interface Settled {
  status: number
  body: string
  contentType: string
}

const inflight = new Map<string, Promise<Settled>>()

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError")
}

function readStale(key: string): string | null {
  try {
    return window.localStorage.getItem(STALE_PREFIX + key)
  } catch {
    return null
  }
}

function writeStale(key: string, body: string): void {
  if (body.length > MAX_STALE_CHARS) return
  try {
    window.localStorage.setItem(STALE_PREFIX + key, body)
  } catch {
    // Storage full / disabled: staleness fallback is best-effort.
  }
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
      const stale = readStale(url)
      if (stale !== null) return { status: 200, body: stale, contentType: "application/json" }
      throw err
    }

    const body = await res.text()
    const contentType = res.headers.get("Content-Type") || "application/json"

    if (res.ok) {
      writeStale(url, body)
      return { status: res.status, body, contentType }
    }

    lastFailure = { status: res.status, body, contentType }
    // Only 429 is worth a quick retry; other 4xx are the caller's problem, 5xx falls back below.
    if (res.status === 429 && attempt === 0) {
      await sleep(retryDelayMs(res))
      continue
    }
    break
  }

  const failure = lastFailure as Settled
  if (failure.status === 429 || failure.status >= 500) {
    const stale = readStale(url)
    if (stale !== null) return { status: 200, body: stale, contentType: "application/json" }
  }
  return failure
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
