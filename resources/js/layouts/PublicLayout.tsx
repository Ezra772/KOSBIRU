import { Link, usePage } from '@inertiajs/react';
import { Camera } from 'lucide-react';
import type { ReactNode } from 'react';

import type { SharedPageProps } from '../types/kosbiru';

interface Props {
    children: ReactNode;
    active?: 'gallery' | 'albums' | 'video';
}

export default function PublicLayout({ children, active = 'gallery' }: Props) {
    const page = usePage<SharedPageProps>();
    const { auth, site } = page.props;
    const toast = page.flash?.toast;

    const brandTitle = site.welcome_title || 'Kos Biru';

    return (
        <div className="flex min-h-screen flex-col bg-white text-[#1a1f36]">
            <header className="sticky top-0 z-30 border-b border-[#f0f2f7] bg-white/95 backdrop-blur-sm">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
                    <Link href="/kosbiru/" className="group flex shrink-0 items-center gap-2">
                        <span className="font-script text-[28px] leading-none font-semibold text-[#464e73] transition-colors group-hover:text-[#2f3654]">
                            {brandTitle}
                        </span>
                        <span className="flex h-4.5 w-5.5 items-center justify-center rounded-[4px] bg-[#464e73] text-white transition-colors group-hover:bg-[#2f3654]">
                            <Camera className="h-3 w-3" />
                        </span>
                    </Link>

                    <div className="flex items-center gap-5 sm:gap-7">
                        <nav className="hidden items-center gap-6 md:flex">
                            <Link
                                href="/kosbiru/#tentang-circle"
                                className="text-xs font-medium text-[#2b3147] transition-colors hover:text-[#464e73]"
                            >
                                Cerita kami
                            </Link>
                            <Link
                                href="/kosbiru/albums"
                                prefetch
                                className={`text-xs font-medium transition-colors ${
                                    active === 'albums'
                                        ? 'font-semibold text-[#464e73]'
                                        : 'text-[#2b3147] hover:text-[#464e73]'
                                }`}
                            >
                                Album
                            </Link>
                            <Link
                                href="/kosbiru/?media_type=video#galeri"
                                className={`text-xs font-medium transition-colors ${
                                    active === 'video'
                                        ? 'font-semibold text-[#464e73]'
                                        : 'text-[#2b3147] hover:text-[#464e73]'
                                }`}
                            >
                                Video
                            </Link>
                            <Link
                                href="/kosbiru/#galeri"
                                className={`text-xs font-medium transition-colors ${
                                    active === 'gallery'
                                        ? 'font-semibold text-[#464e73]'
                                        : 'text-[#2b3147] hover:text-[#464e73]'
                                }`}
                            >
                                Timeline
                            </Link>
                        </nav>

                        {auth.user?.is_admin ? (
                            <Link
                                href="/kosbiru/admin"
                                className="rounded-sm bg-[#464e73] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#343b59]"
                            >
                                Dashboard
                            </Link>
                        ) : (
                            <Link
                                href="/kosbiru/admin/login"
                                className="rounded-sm bg-[#464e73] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#343b59]"
                            >
                                Login Admin
                            </Link>
                        )}
                    </div>
                </div>

                <nav className="flex items-center justify-center gap-5 overflow-x-auto border-t border-[#f2f4f8] px-4 py-2 text-xs md:hidden">
                    <Link
                        href="/kosbiru/"
                        className={`shrink-0 font-medium ${active === 'gallery' ? 'text-[#464e73]' : 'text-[#5b6278]'}`}
                    >
                        Beranda
                    </Link>
                    <Link
                        href="/kosbiru/albums"
                        className={`shrink-0 font-medium ${active === 'albums' ? 'text-[#464e73]' : 'text-[#5b6278]'}`}
                    >
                        Album
                    </Link>
                    <Link
                        href="/kosbiru/?media_type=video#galeri"
                        className={`shrink-0 font-medium ${active === 'video' ? 'text-[#464e73]' : 'text-[#5b6278]'}`}
                    >
                        Video
                    </Link>
                    <Link href="/kosbiru/#tentang-circle" className="shrink-0 font-medium text-[#5b6278]">
                        Cerita kami
                    </Link>
                </nav>
            </header>

            {typeof toast === 'string' && (
                <div className="mx-auto mt-4 w-full max-w-6xl px-5 sm:px-8">
                    <div
                        role="status"
                        className="rounded-lg border border-[#d6dbe8] bg-[#f4f6fb] px-4 py-2.5 text-sm text-[#2b3147]"
                    >
                        {toast}
                    </div>
                </div>
            )}

            <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-12">{children}</main>

            <footer className="border-t border-[#eef0f5] bg-[#fafbfe]">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-6 text-xs text-[#7d8499] sm:flex-row sm:px-8">
                    <p>Arsip Kos Biru &bull; Khusus Circle Kita</p>
                    <div className="flex items-center gap-4">
                        <Link href="/kosbiru/albums" className="hover:text-[#1a1f36]">
                            Semua Album
                        </Link>
                        <Link
                            href={auth.user?.is_admin ? '/kosbiru/admin' : '/kosbiru/admin/login'}
                            className="hover:text-[#1a1f36]"
                        >
                            {auth.user?.is_admin ? 'Dashboard Admin' : 'Admin'}
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
