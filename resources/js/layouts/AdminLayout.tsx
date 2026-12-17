import { Link, usePage } from '@inertiajs/react';
import { Camera, ExternalLink, FolderOpen, Images, LayoutDashboard, LogOut, Settings, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';

import type { SharedPageProps } from '../types/kosbiru';

interface Props {
    children: ReactNode;
    active: 'dashboard' | 'albums' | 'media' | 'admins' | 'settings';
    title?: string;
    subtitle?: string;
    actions?: ReactNode;
}

export default function AdminLayout({ children, active, title, subtitle, actions }: Props) {
    const page = usePage<SharedPageProps>();
    const { auth, status } = page.props;
    const toast = page.flash?.toast;

    const navItems = [
        { key: 'dashboard', label: 'Dashboard', href: '/kosbiru/admin', icon: LayoutDashboard },
        { key: 'albums', label: 'Album', href: '/kosbiru/admin/albums', icon: FolderOpen },
        { key: 'media', label: 'Media', href: '/kosbiru/admin/media', icon: Images },
        { key: 'admins', label: 'Admin', href: '/kosbiru/admin/admins', icon: ShieldCheck },
        { key: 'settings', label: 'Pengaturan', href: '/kosbiru/admin/settings', icon: Settings },
    ] as const;

    return (
        <div className="min-h-screen bg-[#f7f8fc] text-[#1a1f36]">
            <header className="sticky top-0 z-30 border-b border-[#e6e9f2] bg-white/95 backdrop-blur-sm">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
                    <div className="flex items-center gap-6">
                        <Link href="/kosbiru/admin" className="group flex shrink-0 items-center gap-2">
                            <span className="font-script text-[26px] leading-none font-semibold text-[#464e73] transition-colors group-hover:text-[#2f3654]">
                                Kos Biru
                            </span>
                            <span className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#464e73] text-white transition-colors group-hover:bg-[#2f3654]">
                                <Camera className="h-3 w-3" />
                            </span>
                            <span className="rounded-full border border-[#e3e6ef] bg-[#f4f6fb] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#464e73] uppercase">
                                CMS
                            </span>
                        </Link>

                        <nav className="hidden items-center gap-1 md:flex">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = active === item.key;
                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                            isActive
                                                ? 'bg-[#464e73] text-white'
                                                : 'text-[#5b6278] hover:bg-[#f1f3f9] hover:text-[#1a1f36]'
                                        }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-2.5">
                        {auth.user && (
                            <span className="hidden rounded-full border border-[#e5e8f0] bg-[#f8f9fc] px-2.5 py-1 text-[11px] font-medium text-[#5b6278] sm:inline">
                                {auth.user.name}
                            </span>
                        )}
                        <Link
                            href="/kosbiru/"
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#dfe3ee] bg-white px-3 py-1.5 text-xs font-semibold text-[#2b3147] transition-colors hover:border-[#464e73] hover:text-[#1a1f36]"
                        >
                            <ExternalLink className="h-3.5 w-3.5 text-[#464e73]" />
                            <span>Galeri</span>
                        </Link>
                        <Link
                            href="/kosbiru/admin/logout"
                            method="post"
                            as="button"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#e5e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#5b6278] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            <span>Keluar</span>
                        </Link>
                    </div>
                </div>

                <nav className="flex items-center gap-1 overflow-x-auto border-t border-[#eef0f6] bg-white px-4 py-2 md:hidden">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = active === item.key;
                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isActive
                                        ? 'bg-[#464e73] text-white'
                                        : 'text-[#5b6278] hover:bg-[#f1f3f9] hover:text-[#1a1f36]'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>
            </header>

            <main className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
                {(title || actions) && (
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e9f2] pb-5">
                        <div>
                            {subtitle && (
                                <p className="font-script text-2xl leading-none font-semibold text-[#5c658a]">
                                    {subtitle}
                                </p>
                            )}
                            {title && (
                                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1a1f36] sm:text-3xl">
                                    {title}
                                </h1>
                            )}
                        </div>
                        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                    </div>
                )}

                {typeof status === 'string' && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
                        {status}
                    </div>
                )}

                {typeof toast === 'string' && (
                    <div
                        role="status"
                        className="mb-5 rounded-lg border border-[#d6dbe8] bg-white px-4 py-2.5 text-sm font-medium text-[#2b3147] shadow-xs"
                    >
                        {toast}
                    </div>
                )}

                {children}
            </main>
        </div>
    );
}
