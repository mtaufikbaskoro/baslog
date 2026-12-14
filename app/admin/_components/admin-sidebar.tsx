'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  ChevronRight,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings2,
  Users,
  X,
} from 'lucide-react';
import { createContext, useContext, useEffect, useState } from 'react';
import { logout } from '@/app/login/actions';
import NavigationLoading from '../navigation-loading';

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useAdminSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error('useAdminSidebar must be used within AdminSidebarProvider');
  }
  return ctx;
}

/** Provides mobile drawer open/close state across the admin header and sidebar. */
export function AdminSidebarProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null);
  const toggle = () => setOpenPath((prev) => (prev === pathname ? null : pathname));

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPath(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <SidebarContext.Provider value={{ open, setOpen, toggle }}>
      {children}
    </SidebarContext.Provider>
  );
}

/** Mobile-only button in the admin header to open the navigation drawer. */
export function MobileSidebarTrigger() {
  const { open, toggle } = useAdminSidebar();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Buka menu navigasi"
      aria-expanded={open}
      aria-controls="admin-sidebar-drawer"
      className="-ml-1.5 inline-flex items-center justify-center rounded-lg p-1.5 text-[#353a35] hover:bg-[#f1f2f0] lg:hidden"
    >
      <Menu size={20} />
    </button>
  );
}

const ADMIN_SECTIONS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/artikel', label: 'Artikel', icon: FileText, exact: false },
  { href: '/admin/kategori', label: 'Kategori', icon: FolderOpen, exact: false },
  { href: '/admin/komentar', label: 'Komentar', icon: MessageSquare, exact: false },
  { href: '/admin/pengguna', label: 'Pengguna', icon: Users, exact: false },
  { href: '/admin/pengaturan', label: 'Pengaturan', icon: Settings2, exact: false },
] as const;

/** Dynamic header breadcrumb showing the active admin section and sub-route. */
export function AdminBreadcrumb() {
  const pathname = usePathname();
  const section =
    ADMIN_SECTIONS.find((item) =>
      item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? ADMIN_SECTIONS[0];

  const subLabel =
    pathname === '/admin/artikel/baru'
      ? 'Tulis Baru'
      : pathname.startsWith('/admin/artikel/')
        ? 'Sunting'
        : null;

  const Icon = section.icon;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
      <Link
        href="/admin"
        className="hidden items-center rounded-md px-2 py-1 text-[11px] font-medium text-[#737a75] transition-colors hover:bg-[#f7f6f2] hover:text-[#222722] lg:inline-flex"
      >
        Workspace
      </Link>
      <ChevronRight size={13} className="hidden text-[#c2c6c2] lg:inline" aria-hidden="true" />
      <span className="h-4 w-px bg-[#e5e7e6] lg:hidden" aria-hidden="true" />
      <Link
        href={section.href}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#eceae4] bg-[#f7f6f2] px-2.5 py-1 text-[11px] font-medium text-[#222722] transition-colors hover:border-[#dfd9ce]"
      >
        <Icon size={12} className="text-[#bd6849]" aria-hidden="true" />
        <span>{section.label}</span>
      </Link>
      {subLabel && (
        <>
          <ChevronRight size={13} className="hidden text-[#c2c6c2] sm:inline" aria-hidden="true" />
          <span className="hidden text-[11px] font-medium text-[#737a75] sm:inline">{subLabel}</span>
        </>
      )}
    </nav>
  );
}

type AdminSidebarProps = {
  postCount: number;
  userCount: number;
  userName: string;
};

/** Responsive admin sidebar: fixed on desktop and slide-over drawer on mobile. */
export function AdminSidebar({ postCount, userCount, userName }: AdminSidebarProps) {
  const { open, setOpen } = useAdminSidebar();
  const close = () => setOpen(false);

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] transition-[opacity,visibility] duration-300 ease-out motion-reduce:transition-none lg:hidden ${
          open ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0'
        }`}
        onClick={close}
        aria-hidden="true"
      />
      <aside
        id="admin-sidebar-drawer"
        className={`fixed inset-y-0 left-0 z-50 flex w-62 flex-col overflow-y-auto border-r border-[#e9ebed] bg-white px-5 py-7 transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none lg:visible lg:z-10 lg:translate-x-0 lg:pointer-events-auto lg:shadow-none lg:transition-none ${
          open ? 'visible translate-x-0 shadow-xl' : 'pointer-events-none invisible -translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-3">
          <Link href="/" onClick={close} className="font-serif text-2xl font-semibold tracking-tight">
            Baslog<span className="text-[#bd6849]">.</span>
          </Link>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup menu navigasi"
            className="rounded-lg p-1.5 text-[#737a75] hover:bg-[#f7f8f6] hover:text-[#222722] lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mb-3 mt-12 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1a6a2]">
          Workspace
        </p>
        <nav className="space-y-1 text-[13px]">
          <Link href="/admin" prefetch={false} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]">
            <LayoutDashboard size={16} /> Dashboard <NavigationLoading />
          </Link>
          <Link href="/admin/artikel" prefetch={false} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]">
            <FileText size={16} /> Artikel{' '}
            <span className="ml-auto rounded-md bg-[#f1f2f0] px-2 py-0.5 text-[10px]">{postCount}</span>
            <NavigationLoading />
          </Link>
          <Link href="/admin/kategori" prefetch={false} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]">
            <FolderOpen size={16} /> Kategori <NavigationLoading />
          </Link>
          <Link href="/admin/komentar" prefetch={false} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]">
            <MessageSquare size={16} /> Komentar <NavigationLoading />
          </Link>
          <Link href="/admin/pengguna" prefetch={false} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]">
            <Users size={16} /> Pengguna{' '}
            <span className="ml-auto rounded-md bg-[#f1f2f0] px-2 py-0.5 text-[10px]">{userCount}</span>
            <NavigationLoading />
          </Link>
        </nav>

        <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1a6a2]">
          Preferensi
        </p>
        <Link href="/admin/pengaturan" prefetch={false} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#737a75] hover:bg-[#f7f8f6]">
          <Settings2 size={16} /> Pengaturan <NavigationLoading />
        </Link>

        <div className="mt-auto pt-6">
          <div className="rounded-xl bg-[#f7f6f2] p-4">
            <p className="text-xs font-semibold">Ruang menulis Anda</p>
            <p className="mt-1 text-[11px] leading-5 text-[#858981]">
              Simpan ide, tulis cerita, dan bagikan kepada dunia.
            </p>
            <Link href="/" onClick={close} className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ad6245]">
              Lihat situs <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-[#eceeeb] pt-4">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">{userName}</p>
              <p className="mt-0.5 text-[10px] text-[#929791]">Administrator</p>
            </div>
            <form action={logout}>
              <button aria-label="Keluar" className="rounded-md p-2 text-[#878d88] hover:bg-[#f4f5f3] hover:text-[#bd6849]">
                <LogOut size={15} />
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
