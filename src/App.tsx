import React from "react"
import { Routes, Route, Navigate, useLocation } from "react-router-dom"
import { AppShell } from "@/components/layout/AppShell"
import { ToastContainer } from "@/components/ui/toast"
import { GlobalRoseLoader, RoseLoader } from "@/components/ui/loader"
import { applyDocumentSeo, normalizeSeoPath, PUBLIC_ROUTE_SEO, SITE_NAME } from "@/lib/seo"

// Feature Under Development Placeholder
import { FeatureUnderDevelopmentPage } from "@/pages/common/FeatureUnderDevelopmentPage"

// Public Landing Pages (LandingPage stays eager; every other page is code-split)
import LandingPage from "@/pages/landing/LandingPage"
const AboutPage = React.lazy(() => import("@/pages/landing/AboutPage"))
const ExecutiveAnalyticsPage = React.lazy(() => import("@/pages/landing/ExecutiveAnalyticsPage"))
const PricingPage = React.lazy(() => import("@/pages/landing/PricingPage"))
const ContactPage = React.lazy(() => import("@/pages/landing/ContactPage"))
const ProjectPortfolioPage = React.lazy(() => import("@/pages/landing/ProjectPortfolioPage"))
const ProsperityBuilderScorecardPage = React.lazy(() => import("@/pages/landing/ProsperityBuilderScorecardPage"))
const ReportsPage = React.lazy(() => import("@/pages/landing/ReportsPage"))
const ReportDetailPage = React.lazy(() => import("@/pages/landing/ReportDetailPage"))
const VideosPage = React.lazy(() => import("@/pages/landing/VideosPage"))
const AllVideosPage = React.lazy(() => import("@/pages/landing/AllVideosPage"))

// Auth Pages
const LoginPage = React.lazy(() => import("@/pages/auth/LoginPage"))
const SetPasswordPage = React.lazy(() => import("@/pages/auth/SetPasswordPage"))
const InquiriesPage = React.lazy(() => import("@/pages/inquiries/InquiriesPage"))

// CMS Pages (Active Deliverable)
const LandingCMSPage = React.lazy(() => import("@/pages/cms/LandingCMSPage"))
const MediaCreatePage = React.lazy(() => import("@/pages/cms/MediaCreatePage"))
const MediaEditPage = React.lazy(() => import("@/pages/cms/MediaEditPage"))
const ReportCreatePage = React.lazy(() => import("@/pages/cms/ReportCreatePage"))
const ReportEditPage = React.lazy(() => import("@/pages/cms/ReportEditPage"))

// Module Pages (Under Development - uncomment to re-enable in future releases)
const OverallAnalyticsPage = React.lazy(() => import("@/pages/dashboard/OverallAnalyticsPage"))
const AnalyticsPage = React.lazy(() => import("@/pages/dashboard/AnalyticsPage"))
const AnalyticsMakerPage = React.lazy(() => import("@/pages/dashboard/AnalyticsMakerPage"))
const ProjectsPage = React.lazy(() => import("@/pages/projects/ProjectsPage"))
const ProjectLayout = React.lazy(() => import("@/pages/projects/ProjectLayout"))
const ProjectDataPage = React.lazy(() => import("@/pages/projects/ProjectDataPage"))
const ProjectAnalyticsPage = React.lazy(() => import("@/pages/projects/ProjectAnalyticsPage"))
const ProjectIntakePage = React.lazy(() => import("@/pages/projects/ProjectIntakePage"))
const ProjectCalibrationPage = React.lazy(() => import("@/pages/projects/ProjectCalibrationPage"))
const SectionMakerPage = React.lazy(() => import("@/pages/section-maker/SectionMakerPage"))
const SectionMakerCategoryPage = React.lazy(() => import("@/pages/section-maker/SectionMakerCategoryPage"))
const OrdersPage = React.lazy(() => import("@/pages/orders/OrdersPage"))
const PaymentsPage = React.lazy(() => import("@/pages/payments/PaymentsPage"))
const CheckoutPage = React.lazy(() => import("@/pages/checkout/CheckoutPage"))
const CustomerProfilePage = React.lazy(() => import("@/pages/profile/CustomerProfilePage"))
const UsersPage = React.lazy(() => import("@/pages/users/UsersPage"))
const SettingsPage = React.lazy(() => import("@/pages/settings/SettingsPage"))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  React.useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
    } else {
      const targetId = hash.replace("#", "")
      const el = document.getElementById(targetId)
      if (el) {
        el.scrollIntoView({ behavior: "smooth" })
      }
    }
  }, [pathname, hash])
  return null
}

function RouteSeoManager() {
  const { pathname } = useLocation()
  React.useEffect(() => {
    const clean = normalizeSeoPath(pathname)
    // Dynamic report detail pages (/report/:slug) apply their own article metadata once loaded
    if (clean.startsWith("/report/")) return
    const publicSeo = PUBLIC_ROUTE_SEO[clean]
    if (publicSeo) {
      applyDocumentSeo({ ...publicSeo, canonicalPath: clean })
      return
    }
    applyDocumentSeo({
      title: `${SITE_NAME} — Portal`,
      description: "Rose Associates Prosperity Builder Scorecard® workspace.",
      canonicalPath: clean,
      noindex: true,
    })
  }, [pathname])
  return null
}

function TrailingSlashRedirect({ children }: { children: React.ReactNode }) {
  const { pathname, search, hash } = useLocation()
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const normalized = pathname.replace(/\/+$/, "") || "/"
    return <Navigate to={`${normalized}${search}${hash}`} replace />
  }
  return <>{children}</>
}

function LegacyFallbackRedirect() {
  const { pathname, search, hash } = useLocation()
  const cleanSlug = pathname.replace(/^\/+|\/+$/g, "")
  if (cleanSlug.startsWith("rose-report-")) {
    return <Navigate to={`/report/${encodeURIComponent(cleanSlug)}${search}${hash}`} replace />
  }
  return <Navigate to="/" replace />
}

export function App() {
  return (
    <>
      <GlobalRoseLoader />
      <ScrollToTop />
      <RouteSeoManager />
      <TrailingSlashRedirect>
      <AppShell>
        <React.Suspense fallback={<RoseLoader fullScreen />}>
        <Routes>
          {/* Public Landing Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/executive-analytics"
            element={<ExecutiveAnalyticsPage />}
          />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/enterprise-contact" element={<Navigate to="/contact" replace />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          {/* KP */}
          {/* <Route path="/pricing" element={<PricingPage />} /> */}
          <Route path="/pricing" element={<Navigate to="/contact" replace />} />
          <Route path="/project-portfolio" element={<ProjectPortfolioPage />} />
          <Route
            path="/projects-portfolio"
            element={<Navigate to="/project-portfolio" replace />}
          />
          <Route
            path="/prosperity-builder-scorecard"
            element={<ProsperityBuilderScorecardPage />}
          />
          <Route
            path="/report-showcase"
            element={<Navigate to="/prosperity-builder-scorecard" replace />}
          />
          <Route
            path="/services"
            element={<Navigate to="/#services" replace />}
          />
          <Route path="/reports/all" element={<ReportsPage />} />
          <Route path="/reports" element={<Navigate to="/reports/all" replace />} />
          <Route path="/report" element={<VideosPage />} />
          <Route path="/report/:slug" element={<ReportDetailPage />} />
          <Route path="/luminaries-podcasts" element={<VideosPage />} />
          <Route path="/pdf-market-reports" element={<VideosPage />} />
          <Route path="/audio-podcasts" element={<VideosPage />} />
          <Route path="/additional-videos" element={<VideosPage />} />
          <Route path="/videos" element={<VideosPage />} />
          <Route path="/videos/all" element={<AllVideosPage />} />
          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/set-password" element={<SetPasswordPage />} />
          {/* Customer Profile */}
          <Route path="/profile" element={<CustomerProfilePage />} />
          {/* Admin Dashboard */}
          <Route
            path="/overall-analytics"
            element={<OverallAnalyticsPage />}
          />{" "}
          {/* Future: <OverallAnalyticsPage /> */}
          <Route
            path="/analytics"
            element={<AnalyticsPage />}
          />{" "}
          {/* Future: <AnalyticsPage /> */}
          <Route
            path="/analytics-maker"
            element={<AnalyticsMakerPage />}
          />{" "}
          {/* Future: <AnalyticsMakerPage /> */}
          {/* Projects */}
          <Route
            path="/projects"
            element={<ProjectsPage />}
          />{" "}
          {/* Future: <ProjectsPage /> */}
          <Route path="/projects/:id" element={<ProjectLayout />}>
            <Route index element={<Navigate to="intake" replace />} />
            <Route path="data" element={<ProjectDataPage />} />
            <Route path="intake" element={<ProjectIntakePage />} />
            <Route path="calibration" element={<ProjectCalibrationPage />} />
            <Route path="analytics" element={<ProjectAnalyticsPage />} />
          </Route>
          {/* Section Maker */}
          <Route
            path="/section-maker"
            element={<SectionMakerPage />}
          />{" "}
          {/* Future: <SectionMakerPage /> */}
          <Route
            path="/section-maker/:sectionId/categories/:categoryId"
            element={<SectionMakerCategoryPage />}
          />{" "}
          {/* Future: <SectionMakerCategoryPage /> */}
          {/* CMS (Active Deliverable) */}
          <Route path="/landing-cms" element={<LandingCMSPage />} />
          <Route
            path="/landing-cms/media/create"
            element={<MediaCreatePage />}
          />
          <Route
            path="/landing-cms/media/edit/:id"
            element={<MediaEditPage />}
          />
          <Route
            path="/landing-cms/reports/create"
            element={<ReportCreatePage />}
          />
          <Route
            path="/landing-cms/reports/edit/:id"
            element={<ReportEditPage />}
          />
          {/* Admin Management */}
          <Route
            path="/orders"
            element={<OrdersPage />}
          />{" "}
          {/* Future: <OrdersPage /> */}
          <Route
            path="/payments"
            element={<PaymentsPage />}
          />{" "}
          {/* Future: <PaymentsPage /> */}
          <Route path="/users" element={<UsersPage />} />{" "}
          {/* Future: <UsersPage /> */}
          <Route path="/inquiries" element={<InquiriesPage />} />
          <Route
            path="/settings"
            element={<SettingsPage />}
          />{" "}
          {/* Future: <SettingsPage /> */}
          {/* Fallback to legacy /rose-report-* or Home */}
          <Route path="*" element={<LegacyFallbackRedirect />} />
        </Routes>
        </React.Suspense>
      </AppShell>
      </TrailingSlashRedirect>
      <ToastContainer />
    </>
  );
}

export default App
