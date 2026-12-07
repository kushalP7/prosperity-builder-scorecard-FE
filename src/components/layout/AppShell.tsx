"use client"

import * as React from "react"
import { Link, usePathname, useRouter } from "@/lib/router-compat"
import { cn } from "@/lib/utils"
import { useAppStore } from "@/store"
import {
  ChartBarIcon,
  SquaresFourIcon,
  FolderOpenIcon,
  StackIcon,
  ReceiptIcon,
  CurrencyDollarIcon,
  UsersIcon,
  EnvelopeSimpleIcon,
  GearIcon,
  TableIcon,
  XIcon,
  SignOutIcon,
  ListIcon,
  ShieldWarningIcon,
  ArrowLeftIcon,
  UserCircleIcon,
  ShoppingCartIcon,
} from "@phosphor-icons/react"
import { RoseLoader } from "@/components/ui/loader"
import {
  canAccessRoute,
  canAccessModule,
  customerHasUnpaidInvoice,
  hasActiveSubscription,
  isCustomerRole,
  isStaffRole,
  getCustomerHomePath,
  AppModule,
} from "@/lib/permissions"

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, currentUser, logout, setCurrentUser } = useAppStore()
  const router = useRouter()
  const rawPathname = usePathname()
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, "") : rawPathname
  const [mounted, setMounted] = React.useState(false)
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  const entitlementRefreshed = React.useRef(false)

  const PUBLIC_ROUTES = [
    "/",
    "/login",
    "/set-password",
    "/checkout",
    "/about",
    "/contact",
    "/enterprise-contact",
    "/pricing",
    "/services",
    "/videos",
    "/videos/all",
    "/luminaries-podcasts",
    "/pdf-market-reports",
    "/audio-podcasts",
    "/additional-videos",
    "/report-showcase",
    "/reports",
    "/reports/all",
    "/report",
    "/project-portfolio",
    "/projects-portfolio",
    "/executive-analytics",
    "/prosperity-builder-scorecard",
  ]
  const isPublicPage =
    PUBLIC_ROUTES.includes(pathname) ||
    pathname.startsWith("/videos") ||
    pathname.startsWith("/report/") ||
    pathname.startsWith("/project-portfolio") ||
    pathname.startsWith("/projects-portfolio") ||
    pathname.startsWith("/executive-analytics") ||
    pathname.startsWith("/prosperity-builder-scorecard")

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Re-fetch /auth/me once per session so mark-paid / entitlement changes
  // are not stuck behind a stale localStorage user (subscriptionStatus).
  React.useEffect(() => {
    if (!mounted || !isAuthenticated || entitlementRefreshed.current) return
    entitlementRefreshed.current = true
    let cancelled = false
    ;(async () => {
      try {
        const { apiClient, invalidateSession } = await import("@/lib/api")
        const me = await apiClient.getMe()
        if (cancelled) return
        if (me) {
          setCurrentUser(me as any)
          return
        }
        // Stale localStorage user with dead tokens → force login
        invalidateSession()
      } catch {
        if (!cancelled) {
          const { invalidateSession } = await import("@/lib/api")
          invalidateSession()
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [mounted, isAuthenticated, setCurrentUser])

  React.useEffect(() => {
    if (mounted && !isAuthenticated && !isPublicPage) {
      const redirect = encodeURIComponent(pathname || "/projects")
      router.push(`/login?redirect=${redirect}`)
    }
  }, [mounted, isAuthenticated, isPublicPage, pathname, router])

  // Automatically close mobile sidebar on route change
  React.useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  const userRole = (currentUser?.role || 'customer').toLowerCase()
  const subStatus = currentUser?.subscriptionStatus
  const customer = isCustomerRole(userRole)
  const staff = isStaffRole(userRole)
  const subscribed = hasActiveSubscription(subStatus)
  const isRouteAllowed = canAccessRoute(userRole, pathname, subStatus)
  const [hasUnpaidInvoice, setHasUnpaidInvoice] = React.useState(false)

  React.useEffect(() => {
    if (!mounted || !isAuthenticated || !customer || subscribed) {
      setHasUnpaidInvoice(false)
      return
    }
    let cancelled = false
    ;(async () => {
      const unpaid = await customerHasUnpaidInvoice()
      if (!cancelled) setHasUnpaidInvoice(unpaid)
    })()
    return () => {
      cancelled = true
    }
  }, [mounted, isAuthenticated, customer, subscribed, currentUser?.id])

  const customerHome = getCustomerHomePath(subStatus, hasUnpaidInvoice)

  // Customers on admin/restricted routes → profile (subscribed/unpaid) or checkout
  React.useEffect(() => {
    if (!mounted || !isAuthenticated || isPublicPage) return
    if (customer && !isRouteAllowed) {
      router.replace(customerHome)
    }
  }, [mounted, isAuthenticated, isPublicPage, customer, isRouteAllowed, customerHome, router])

  // Staff who hit /profile (or other customer-only routes) → projects
  React.useEffect(() => {
    if (!mounted || !isAuthenticated || isPublicPage) return
    if (staff && !isRouteAllowed) {
      router.replace("/projects")
    }
  }, [mounted, isAuthenticated, isPublicPage, staff, isRouteAllowed, router])

  // If on public pages (/ or /login), render children standalone without admin sidebar/header
  if (isPublicPage) {
    return <>{children}</>
  }

  // Prevent flash of protected content before mounting auth check
  if (!mounted || (!isAuthenticated && !isPublicPage)) {
    return <RoseLoader fullScreen />
  }

  // Avoid flashing Access Restricted while customer/staff redirect runs
  if ((customer || staff) && !isRouteAllowed) {
    return <RoseLoader fullScreen />
  }

  // Customer sidebar is a strict whitelist (never inherit admin modules).
  // Staff/admin never see Profile — that module is customer-only.
  // Unpaid invoice → Profile first (status), not another Buy package CTA as home.
  const navItems: Array<{ href: string; label: string; icon: any; module: AppModule | 'checkout' }> = customer
    ? [
        ...(subscribed
          ? [
              { href: "/analytics", label: "Dashboard", icon: SquaresFourIcon, module: 'analytics' as const },
              { href: "/projects", label: "Projects", icon: FolderOpenIcon, module: 'projects' as const },
            ]
          : hasUnpaidInvoice
            ? []
            : [{ href: "/checkout", label: "Buy package", icon: ShoppingCartIcon, module: 'checkout' as const }]),
        { href: "/profile", label: "Profile", icon: UserCircleIcon, module: 'profile' },
      ]
    : (
        [
          { href: "/overall-analytics", label: "Overall Dashboard", icon: ChartBarIcon, module: 'overall-analytics' },
          { href: "/analytics", label: "Dashboard", icon: SquaresFourIcon, module: 'analytics' },
          { href: "/projects", label: "Projects", icon: FolderOpenIcon, module: 'projects' },
          { href: "/section-maker", label: "Section Maker", icon: StackIcon, module: 'section-maker' },
          { href: "/orders", label: "Orders", icon: ReceiptIcon, module: 'orders' },
          { href: "/payments", label: "Payments", icon: CurrencyDollarIcon, module: 'payments' },
          { href: "/users", label: "Users", icon: UsersIcon, module: 'users' },
          { href: "/inquiries", label: "Inquiries", icon: EnvelopeSimpleIcon, module: 'inquiries' },
          { href: "/settings", label: "Settings", icon: GearIcon, module: 'settings' },
          { href: "/landing-cms", label: "Landing CMS", icon: TableIcon, module: 'landing-cms' },
        ] as Array<{ href: string; label: string; icon: any; module: AppModule }>
      ).filter((item) => canAccessModule(userRole, item.module, subStatus))

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">

      {/* MOBILE DRAWER BACKDROP */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden transition-opacity"
        />
      )}

      {/* SIDEBAR (DESKTOP FIXED + MOBILE SLIDE-OUT DRAWER) */}
      <aside
        className={cn(
          "fixed md:static inset-y-0 left-0 z-50 w-64 bg-surface flex flex-col border-r border-slate-200/80 shadow-xl md:shadow-none transition-transform duration-300 ease-in-out shrink-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Sidebar Header with Brand Logo (Center Aligned) & Mobile Close Button */}
        <div className="relative px-4 py-5 min-h-[4.5rem] flex items-center justify-center border-b border-slate-100 md:border-b-0">
          <Link href={customer ? customerHome : "/projects"} className="flex items-center justify-center w-full">
            <img src="/branding/logo.png" alt="Rose Associates" className="max-h-12 w-auto object-contain mx-auto" />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute right-3 top-1/2 -translate-y-1/2 md:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <XIcon weight="bold" className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                  isActive
                    ? "bg-[#B5111B] text-white shadow-xs font-bold"
                    : "text-slate-700 hover:bg-[#B5111B]/10 hover:text-[#B5111B]"
                )}
              >
                <item.icon weight="duotone" className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* User Profile & Logout Bottom Card */}
        {currentUser && (
          <div className="p-3 border-t border-slate-200/80 bg-slate-50/80 mt-auto shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className="w-8 h-8 rounded-full bg-[#B5111B]/10 text-[#B5111B] flex items-center justify-center font-bold text-xs border border-[#B5111B]/20 shrink-0 shadow-2xs mt-0.5 overflow-hidden">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (currentUser.name ? currentUser.name.charAt(0) : "A").toUpperCase()
                  )}
                </div>
                <div className="flex flex-col text-left min-w-0 flex-1">
                  <span className="text-xs font-bold text-slate-900 truncate leading-tight" title={currentUser.name}>
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate font-medium mt-0.5" title={currentUser.email}>
                    {currentUser.email}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Log Out"
                className="p-1.5 rounded-xl text-slate-500 hover:text-[#B5111B] hover:bg-red-50 border border-slate-200/80 hover:border-red-200 transition-all cursor-pointer shrink-0 flex items-center justify-center mt-0.5"
              >
                <SignOutIcon weight="bold" className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top Header Bar with Mobile Hamburger Button */}
        <header className="min-h-[64px] py-2 bg-surface flex items-center justify-between px-4 sm:px-6 shrink-0 border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Toggle Button */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200"
              aria-label="Open sidebar navigation"
            >
              <ListIcon weight="bold" className="w-5 h-5" />
            </button>

            <div id="app-header-title" className="flex flex-col justify-center">
              {pathname !== '/section-maker' && !pathname.startsWith('/projects') && pathname !== '/analytics-maker' && (
                <h1 className="text-lg sm:text-xl font-bold text-foreground">
                  {navItems.find(i => i.href === pathname || (i.href !== "/" && pathname.startsWith(i.href)))?.label || "Overview"}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div id="app-header-actions" className="flex items-center gap-3"></div>
            {currentUser?.name && (
              <p className="hidden sm:block text-sm text-slate-700 truncate max-w-[220px] md:max-w-xs">
                Welcome, <span className="font-bold text-slate-900">{currentUser.name}</span>
              </p>
            )}
          </div>
        </header>

        {/* Scrollable Page Body with RBAC Route Guard Fallback */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          {!isRouteAllowed ? (
            <div className="max-w-lg mx-auto my-12 p-8 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-4">
              <div className="w-14 h-14 bg-red-50 text-[#B5111B] rounded-2xl flex items-center justify-center mx-auto border border-red-100">
                <ShieldWarningIcon weight="duotone" className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
                <p className="text-sm text-slate-500">
                  Your current account role (<span className="font-semibold text-slate-800 capitalize">{customer ? "Client" : userRole.replace(/_/g, " ")}</span>) does not have authorization to view or configure this administrative section.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href={customer ? customerHome : "/projects"}
                  className="inline-flex items-center gap-2 bg-[#B5111B] hover:bg-[#8F0D15] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all"
                >
                  <ArrowLeftIcon weight="bold" className="w-4 h-4" />
                  <span>
                    {customer
                      ? subscribed || hasUnpaidInvoice
                        ? "Go to Profile"
                        : "Buy package"
                      : "Go to Projects"}
                  </span>
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  )
}
