import { extractIframeSrc, getYouTubeThumbnail, getYouTubeVideoId } from "@/lib/media-api"

export const SITE_URL = "https://roseassociates.com"
export const SITE_NAME = "Rose & Associates Southeast, Inc."
export const DEFAULT_OG_IMAGE = `${SITE_URL}/reports/rose_community_hero.jpg`

const PRODUCTION_HOSTS = new Set(["roseassociates.com", "www.roseassociates.com"])

export interface SeoConfig {
  title: string
  description: string
  canonicalPath: string
  ogType?: "website" | "article"
  image?: string
  noindex?: boolean
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

/** Minimal media fields needed for VideoObject / PodcastSeries JSON-LD. */
export type MediaSeoItem = {
  id: string
  title: string
  mediaType: "video" | "audio" | "document" | string
  sourceUrl?: string
  description?: string
  createdAt?: string
  updatedAt?: string
  category?: string
}

/** Returns true only when running on the live production domain (guards staging/preview hosts). */
export function isIndexableHost(): boolean {
  if (typeof window === "undefined") return true
  return PRODUCTION_HOSTS.has(window.location.hostname.toLowerCase())
}

/** Normalizes relative or absolute asset paths into a canonical https://roseassociates.com URL. */
export function toAbsoluteUrl(pathOrUrl?: string, fallback = DEFAULT_OG_IMAGE): string {
  const raw = (pathOrUrl || "").trim()
  if (!raw) return fallback
  if (/^https?:\/\//i.test(raw)) return raw
  const normalizedPath = raw.startsWith("/") ? raw : `/${raw}`
  return `${SITE_URL}${normalizedPath}`
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => {
      const clean = normalizeSeoPath(item.path)
      return {
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: clean === "/" ? `${SITE_URL}/` : `${SITE_URL}${clean}`,
      }
    }),
  }
}

const ORGANIZATION_ID = `${SITE_URL}/#organization`
const FOUNDER_ID = `${SITE_URL}/#kathleen-rose`

const ORGANIZATION_ENTITY: Record<string, unknown> = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  alternateName: "Rose Associates",
  url: SITE_URL,
  logo: `${SITE_URL}/branding/logo.png`,
  image: DEFAULT_OG_IMAGE,
  foundingDate: "1992",
  email: "info@roseassociates.com",
  telephone: "+1-704-896-0094",
  sameAs: [
    "https://www.linkedin.com/company/roseassociatessoutheastinc/",
    "https://www.linkedin.com/newsletters/rose-report-7482478285134729216",
    "https://www.youtube.com/@RoseAssociatesNC",
  ],
  founder: {
    "@id": FOUNDER_ID,
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "P.O. Box 910",
    addressLocality: "Davidson",
    addressRegion: "NC",
    postalCode: "28036",
    addressCountry: "US",
  },
  areaServed: "Southeastern United States",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: "info@roseassociates.com",
    telephone: "+1-704-896-0094",
    areaServed: "US",
    availableLanguage: "English",
  },
  description:
    "Strategic real estate and economic development advisory firm providing the Prosperity Builder Scorecard® for private, institutional, and municipal clients.",
}

const KATHLEEN_ROSE_ENTITY: Record<string, unknown> = {
  "@type": "Person",
  "@id": FOUNDER_ID,
  name: "Kathleen Rose",
  honorificSuffix: "CCIM, CRE",
  jobTitle: "Founder, President & CEO",
  worksFor: {
    "@id": ORGANIZATION_ID,
  },
  image: `${SITE_URL}/team/kathleen_rose.png`,
  url: `${SITE_URL}/about`,
  description:
    "Founder, President, and CEO of Rose & Associates Southeast, Inc., advising municipalities and developers across the Carolinas and Southeast since 1992.",
}

export const PUBLIC_ROUTE_SEO: Record<string, Omit<SeoConfig, "canonicalPath">> = {
  "/": {
    title: "Rose Associates - Kathleen Rose, CCIM - Davidson, NC",
    description:
      "Strategic real estate advisory, economic development consulting, and the Prosperity Builder Scorecard® for communities across the Carolinas and Southeast since 1992.",
    jsonLd: [
      ORGANIZATION_ENTITY,
      KATHLEEN_ROSE_ENTITY,
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Rose Associates — Prosperity Builder Scorecard®",
        url: `${SITE_URL}/`,
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  },
  "/about": {
    title: "About Us — Kathleen Rose, CCIM, CRE | Rose Associates",
    description:
      "Meet Kathleen Rose, CCIM, CRE and learn how Rose & Associates Southeast, Inc. in Davidson, NC has guided municipalities, institutions, and developers since 1992.",
    image: `${SITE_URL}/team/kathleen_rose.png`,
    jsonLd: [
      ORGANIZATION_ENTITY,
      KATHLEEN_ROSE_ENTITY,
      {
        "@type": "AboutPage",
        name: "About Rose & Associates Southeast, Inc.",
        url: `${SITE_URL}/about`,
        mainEntity: { "@id": FOUNDER_ID },
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "About Us", path: "/about" },
      ]),
    ],
  },
  "/prosperity-builder-scorecard": {
    title: "Prosperity Builder Scorecard® | Rose Associates",
    description:
      "90+ verified community indicators across 12 Quality of Life categories simplified into actionable economic development insights.",
    jsonLd: [
      {
        "@type": "Service",
        name: "Prosperity Builder Scorecard®",
        provider: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE_NAME, url: SITE_URL },
        url: `${SITE_URL}/prosperity-builder-scorecard`,
        description:
          "Comprehensive municipal and community scorecard evaluating 12 Quality of Life categories with verified federal, state, and local data.",
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Prosperity Builder Scorecard®", path: "/prosperity-builder-scorecard" },
      ]),
    ],
  },
  "/executive-analytics": {
    title: "Executive Analytics Showcase | Prosperity Builder Scorecard®",
    description:
      "Interactive Quality of Life analytics, national benchmarks, and category performance dashboards by Rose Associates.",
    jsonLd: [
      {
        "@type": "WebPage",
        name: "Executive Analytics Showcase",
        url: `${SITE_URL}/executive-analytics`,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Executive Analytics", path: "/executive-analytics" },
      ]),
    ],
  },
  "/project-portfolio": {
    title: "Project Portfolio & Community Engagements | Rose Associates",
    description:
      "Explore real-estate, land use, and Prosperity Builder Scorecard® engagements completed across North Carolina, South Carolina, and the Southeast.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "Project Portfolio & Community Engagements",
        url: `${SITE_URL}/project-portfolio`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Project Portfolio", path: "/project-portfolio" },
      ]),
    ],
  },
  "/report": {
    title: "The Rose Report | Media Sphere | Rose Associates",
    description:
      "Featured market intelligence, economic development commentary, and LinkedIn newsletters authored by Kathleen Rose, CCIM, CRE.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "The Rose Report — Media Sphere",
        url: `${SITE_URL}/report`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "The Rose Report", path: "/report" },
      ]),
    ],
  },
  "/luminaries-podcasts": {
    title: "Luminaries Podcasts | Media Sphere | Rose Associates",
    description:
      "Video interviews and executive conversations with municipal leaders, planners, and economic development luminaries.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "Luminaries Podcasts",
        url: `${SITE_URL}/luminaries-podcasts`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Media Sphere", path: "/report" },
        { name: "Luminaries Podcasts", path: "/luminaries-podcasts" },
      ]),
    ],
  },
  "/pdf-market-reports": {
    title: "PDF Market Reports | Media Sphere | Rose Associates",
    description:
      "Downloadable commercial real estate, municipal growth, and community market research PDF reports from Rose Associates.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "PDF Market Reports",
        url: `${SITE_URL}/pdf-market-reports`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Media Sphere", path: "/report" },
        { name: "PDF Market Reports", path: "/pdf-market-reports" },
      ]),
    ],
  },
  "/audio-podcasts": {
    title: "Audio Podcasts | Media Sphere | Rose Associates",
    description:
      "Listen to economic development, land use, and strategic real estate advisory podcasts hosted by Kathleen Rose, CCIM, CRE.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "Audio Podcasts",
        url: `${SITE_URL}/audio-podcasts`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Media Sphere", path: "/report" },
        { name: "Audio Podcasts", path: "/audio-podcasts" },
      ]),
    ],
  },
  "/additional-videos": {
    title: "Additional Videos & Podcasts | Media Sphere | Rose Associates",
    description:
      "Special broadcasts, community briefings, and advisory video presentations from Rose Associates.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "Additional Videos & Podcasts",
        url: `${SITE_URL}/additional-videos`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Media Sphere", path: "/report" },
        { name: "Additional Videos & Podcasts", path: "/additional-videos" },
      ]),
    ],
  },
  "/videos/all": {
    title: "All Videos & Broadcasts | Rose Associates",
    description:
      "Browse the complete archive of Luminaries podcast episodes and advisory video presentations from Rose Associates.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "All Videos & Broadcasts",
        url: `${SITE_URL}/videos/all`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Media Sphere", path: "/report" },
        { name: "All Videos", path: "/videos/all" },
      ]),
    ],
  },
  "/reports/all": {
    title: "All Published Reports | Rose Associates",
    description:
      "Read and download published Rose Reports and Prosperity Builder Scorecard® community studies.",
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: "Published Reports — Rose Associates",
        url: `${SITE_URL}/reports/all`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "All Published Reports", path: "/reports/all" },
      ]),
    ],
  },
  "/contact": {
    title: "Contact Rose Associates | Davidson, NC Advisory",
    description:
      "Contact Rose & Associates Southeast, Inc. in Davidson, NC for Prosperity Builder Scorecard® assessments, municipal advisory, and speaking inquiries.",
    jsonLd: [
      ORGANIZATION_ENTITY,
      {
        "@type": "ContactPage",
        name: "Contact Rose Associates",
        url: `${SITE_URL}/contact`,
        mainEntity: { "@id": ORGANIZATION_ID },
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Contact Us", path: "/contact" },
      ]),
    ],
  },
}

function upsertMetaTag(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement("meta")
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute("content", content)
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (!el) {
    el = document.createElement("link")
    el.setAttribute("rel", "canonical")
    document.head.appendChild(el)
  }
  el.setAttribute("href", href)
}

function stripContext(node: Record<string, unknown>): Record<string, unknown> {
  if (!("@context" in node)) return node
  const { "@context": _ignored, ...rest } = node
  return rest
}

function upsertJsonLd(data?: Record<string, unknown> | Record<string, unknown>[]) {
  const existing = document.head.querySelector('script[data-rose-seo="jsonld"]')
  if (!data || (Array.isArray(data) && data.length === 0)) {
    if (existing) existing.remove()
    return
  }
  const payload = Array.isArray(data)
    ? {
        "@context": "https://schema.org",
        "@graph": data.map(stripContext),
      }
    : {
        "@context": "https://schema.org",
        ...stripContext(data),
      }
  const script = existing || document.createElement("script")
  script.setAttribute("type", "application/ld+json")
  script.setAttribute("data-rose-seo", "jsonld")
  script.textContent = JSON.stringify(payload)
  if (!existing) document.head.appendChild(script)
}

export function normalizeSeoPath(rawPath: string): string {
  if (!rawPath || rawPath === "/") return "/"
  return rawPath.replace(/\/+$/, "") || "/"
}

function absoluteMediaUrl(path: string, itemId?: string): string {
  const base = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`
  if (!itemId) return base
  return `${base}?id=${encodeURIComponent(itemId)}`
}

function isDirectMediaFile(url?: string): boolean {
  if (!url) return false
  return /\.(mp4|webm|mov|m4v|mp3|wav|m4a|ogg)(\?.*)?$/i.test(url.trim())
}

export function buildVideoObject(item: MediaSeoItem, pageUrl: string): Record<string, unknown> {
  const ytId = getYouTubeVideoId(item.sourceUrl)
  const extracted = extractIframeSrc(item.sourceUrl) || item.sourceUrl || undefined
  const isDirect = isDirectMediaFile(extracted)
  const embedUrl = ytId
    ? `https://www.youtube.com/embed/${ytId}`
    : !isDirect
      ? extracted
      : undefined
  const contentUrl = isDirect ? extracted : undefined
  const thumbnail = getYouTubeThumbnail(item.sourceUrl) || DEFAULT_OG_IMAGE

  return {
    "@type": "VideoObject",
    name: item.title,
    description: item.description || item.title,
    thumbnailUrl: thumbnail,
    uploadDate: item.createdAt || item.updatedAt || undefined,
    ...(contentUrl ? { contentUrl } : {}),
    ...(embedUrl ? { embedUrl } : {}),
    ...(ytId ? { sameAs: `https://www.youtube.com/watch?v=${ytId}` } : {}),
    url: pageUrl,
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  }
}

export function buildPodcastEpisode(
  item: MediaSeoItem,
  pageUrl: string,
  withVideo = false,
): Record<string, unknown> {
  const episode: Record<string, unknown> = {
    "@type": "PodcastEpisode",
    name: item.title,
    description: item.description || item.title,
    datePublished: item.createdAt || item.updatedAt || undefined,
    url: pageUrl,
  }
  if (withVideo) {
    episode.associatedMedia = buildVideoObject(item, pageUrl)
  } else if (item.sourceUrl) {
    const extracted = extractIframeSrc(item.sourceUrl) || item.sourceUrl
    const isDirect = isDirectMediaFile(extracted)
    episode.associatedMedia = {
      "@type": "AudioObject",
      name: item.title,
      ...(isDirect ? { contentUrl: extracted } : { embedUrl: extracted }),
    }
  }
  return episode
}

/** Enrich media-sphere routes with VideoObject / PodcastSeries after CMS items load. */
export function buildMediaSphereJsonLd(
  rawPath: string,
  items: MediaSeoItem[],
): Record<string, unknown>[] {
  const path = normalizeSeoPath(rawPath)
  const pageMeta = PUBLIC_ROUTE_SEO[path]
  const pageUrl = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`
  const schemas: Record<string, unknown>[] = []

  if (pageMeta?.jsonLd) {
    const base = Array.isArray(pageMeta.jsonLd) ? pageMeta.jsonLd : [pageMeta.jsonLd]
    schemas.push(...base)
  } else {
    schemas.push({
      "@type": "CollectionPage",
      name: pageMeta?.title || "Media Sphere",
      url: pageUrl,
    })
  }

  const videos = items.filter((i) => i.mediaType === "video").slice(0, 12)
  const audios = items.filter((i) => i.mediaType === "audio").slice(0, 12)

  if (
    (path === "/luminaries-podcasts" ||
      path === "/additional-videos" ||
      path === "/videos/all") &&
    videos.length > 0
  ) {
    const seriesName =
      path === "/additional-videos"
        ? "Additional Videos & Podcasts"
        : path === "/videos/all"
          ? "Rose Associates Video Archive"
          : "Luminaries Podcasts"

    schemas.push({
      "@type": "ItemList",
      name: seriesName,
      numberOfItems: videos.length,
      itemListElement: videos.map((v, index) => {
        const cat = (v.category || "").toLowerCase()
        const isAdd = cat.includes("additional") || cat.includes("special")
        const targetRoute =
          path === "/videos/all"
            ? isAdd
              ? "/additional-videos"
              : "/luminaries-podcasts"
            : path
        return {
          "@type": "ListItem",
          position: index + 1,
          item: buildVideoObject(v, absoluteMediaUrl(targetRoute, v.id)),
        }
      }),
    })

    if (path === "/luminaries-podcasts" || path === "/additional-videos") {
      schemas.push({
        "@type": "PodcastSeries",
        name: seriesName,
        description: pageMeta?.description,
        url: pageUrl,
        publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        author: { "@type": "Person", name: "Kathleen Rose", honorificSuffix: "CCIM, CRE" },
        episode: videos.map((v) =>
          buildPodcastEpisode(v, absoluteMediaUrl(path, v.id), true),
        ),
      })
    }
  }

  if (path === "/audio-podcasts" && audios.length > 0) {
    schemas.push({
      "@type": "PodcastSeries",
      name: "Rose Associates Audio Podcasts",
      description: pageMeta?.description,
      url: pageUrl,
      publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      author: { "@type": "Person", name: "Kathleen Rose", honorificSuffix: "CCIM, CRE" },
      episode: audios.map((a) => buildPodcastEpisode(a, pageUrl, false)),
    })
  }

  return schemas
}

export function applyMediaRouteSeo(path: string, items: MediaSeoItem[]) {
  const clean = normalizeSeoPath(path)
  const base = PUBLIC_ROUTE_SEO[clean]
  if (!base) return
  applyDocumentSeo({
    ...base,
    canonicalPath: clean,
    jsonLd: buildMediaSphereJsonLd(clean, items),
  })
}

export function applyDocumentSeo(config: SeoConfig) {
  if (typeof document === "undefined") return
  const cleanPath = normalizeSeoPath(config.canonicalPath)
  const canonicalUrl = cleanPath === "/" ? `${SITE_URL}/` : `${SITE_URL}${cleanPath}`
  const imageUrl = toAbsoluteUrl(config.image, DEFAULT_OG_IMAGE)
  const ogType = config.ogType || "website"
  const shouldNoindex = Boolean(config.noindex) || !isIndexableHost()

  document.title = config.title
  upsertMetaTag("name", "description", config.description)
  upsertMetaTag("name", "robots", shouldNoindex ? "noindex, nofollow" : "index, follow")
  upsertCanonical(canonicalUrl)

  upsertMetaTag("property", "og:site_name", SITE_NAME)
  upsertMetaTag("property", "og:locale", "en_US")
  upsertMetaTag("property", "og:type", ogType)
  upsertMetaTag("property", "og:title", config.title)
  upsertMetaTag("property", "og:description", config.description)
  upsertMetaTag("property", "og:url", canonicalUrl)
  upsertMetaTag("property", "og:image", imageUrl)
  upsertMetaTag("property", "og:image:alt", config.title)

  upsertMetaTag("name", "twitter:card", "summary_large_image")
  upsertMetaTag("name", "twitter:title", config.title)
  upsertMetaTag("name", "twitter:description", config.description)
  upsertMetaTag("name", "twitter:image", imageUrl)

  upsertJsonLd(config.jsonLd)
}
