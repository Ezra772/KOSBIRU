import { Link, usePage } from '@inertiajs/react';
import { Camera, ExternalLink, FolderOpen, Images, LayoutDashboard, LogOut, Settings } from 'lucide-react';
import type { ReactNode } from 'react';

import type { SharedPageProps } from '../types/kosbiru';

interface Props {
    children: ReactNode;
    active: 'dashboard' | 'albums' | 'media' | 'settings';
    title?: string;
}

export default function AdminLayout({ children, active, title }: Props) {
    const page = usePage<SharedPageProps>();
    const { auth, status } = page.props;
    const toast = page.flash?.toast;

    const navItems = [
        { key: 'dashboard', label: 'Dashboard', href: '/kosbiru/admin', icon: LayoutDashboard },
        { key: 'albums', label: 'Album', href: '/kosbiru/admin/albums', icon: FolderOpen },
        { key: 'media', label: 'Media', href: '/kosbiru/admin/media', icon: Images },
        { key: 'settings', label: 'Pengaturan', href: '/kosbiru/admin/settings', icon: Settings },
    ] as const;

    return (
        <div className="min-h-screen bg-[#060d1a] text-[#f1f5f9]">
            <header className="sticky top-0 z-30 border-b border-[#1c3157]/80 bg-[#07101f]/95 backdrop-blur-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-6">
                        <Link href="/kosbiru/admin" className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2a4a82] bg-[#0e1e38] text-[#38bdf8]">
                                <Camera className="h-4 w-4" />
                            </span>
                            <div className="leading-none">
                                <span className="font-serif text-lg text-white">Kos Biru</span>
                                <span className="block text-[10px] font-medium text-[#7fa1d1]">CMS Admin</span>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-1 md:flex">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = active === item.key;
                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                                            isActive
                                                ? 'bg-[#14294c] text-white'
                                                : 'text-[#8ea9d2] hover:bg-[#0d1c35] hover:text-white'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        {auth.user && <span className="hidden text-xs text-[#7fa1d1] sm:inline">{auth.user.name}</span>}
                        <Link
                            href="/kosbiru/"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f3761] bg-[#0b172c] px-2.5 py-1.5 text-xs font-medium text-[#a5c0e8] transition-colors hover:border-[#38bdf8]/50 hover:text-white"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Galeri</span>
                        </Link>
                        <Link
                            href="/kosbiru/admin/logout"
                            method="post"
                            as="button"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#263d66] bg-[#0d1b33] px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:border-rose-500/50 hover:text-rose-200"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            <span>Keluar</span>
                        </Link>
                    </div>
                </div>

                <nav className="flex items-center gap-1 overflow-x-auto border-t border-[#152745] px-4 py-2 md:hidden">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = active === item.key;
                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                                    isActive
                                        ? 'bg-[#14294c] text-white'
                                        : 'text-[#8ea9d2] hover:bg-[#0d1c35] hover:text-white'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
                {title && (
                    <div className="mb-6">
                        <h1 className="font-serif text-2xl text-white sm:text-3xl">{title}</h1>
                    </div>
                )}

                {typeof status === 'string' && (
                    <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-2.5 text-sm text-amber-200">
                        {status}
                    </div>
                )}

                {typeof toast === 'string' && (
                    <div
                        role="status"
                        className="mb-5 rounded-xl border border-[#38bdf8]/40 bg-[#0d2342] px-4 py-2.5 text-sm text-[#bae6fd]"
                    >
                        {toast}
                    </div>
                )}

                {children}
            </main>
        </div>
    );
}
