import { Link } from '@inertiajs/react';

import type { PaginationLink } from '../types/kosbiru';

interface Props {
    links: PaginationLink[];
    currentPage: number;
    lastPage: number;
}

export default function Pagination({ links, currentPage, lastPage }: Props) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <nav
            aria-label="Navigasi halaman"
            className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef4] pt-6"
        >
            <p className="text-xs text-[#7c8399]">
                Halaman {currentPage} dari {lastPage}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
                {links.map((link, idx) => {
                    const label = link.label
                        .replace('&laquo; Previous', 'Sebelumnya')
                        .replace('Next &raquo;', 'Berikutnya');

                    if (!link.url) {
                        return (
                            <span
                                key={`${label}-${idx}`}
                                className="rounded border border-[#eef0f6] px-3 py-1.5 text-xs text-[#b5bbc9]"
                            >
                                {label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={`${label}-${idx}`}
                            href={link.url}
                            preserveScroll
                            className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors ${
                                link.active
                                    ? 'border-[#464e73] bg-[#464e73] text-white'
                                    : 'border-[#e1e4ee] bg-white text-[#4a5168] hover:border-[#464e73] hover:text-[#1a1f36]'
                            }`}
                        >
                            {label}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
