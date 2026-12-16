import { Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, Image, Search, Video } from 'lucide-react';
import { useState } from 'react';

import MediaGrid from '../../components/MediaGrid';
import MediaLightbox from '../../components/MediaLightbox';
import Pagination from '../../components/Pagination';
import PublicLayout from '../../layouts/PublicLayout';
import { formatDateId } from '../../lib/format';
import type { Album, Paginator, PublicMediaItem, SharedPageProps } from '../../types/kosbiru';

interface AlbumShowFilters {
    media_type: 'all' | 'photo' | 'video';
    sort: 'newest' | 'oldest';
    q: string | null;
    page: number;
}

interface Props {
    album: Album;
    media: Paginator<PublicMediaItem>;
    filters: AlbumShowFilters;
    photo_count: number;
    video_count: number;
}

export default function AlbumShow({ album, media, filters, photo_count, video_count }: Props) {
    const { site } = usePage<SharedPageProps>().props;
    const [searchText, setSearchText] = useState(filters.q ?? '');
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    const applyFilters = (patch: Partial<AlbumShowFilters>) => {
        const next = {
            media_type: patch.media_type ?? filters.media_type,
            sort: patch.sort ?? filters.sort,
            q: patch.q !== undefined ? patch.q : filters.q,
        };

        const params: Record<string, string> = {};
        if (next.media_type !== 'all') {
            params.media_type = next.media_type;
        }
        if (next.sort !== 'newest') {
            params.sort = next.sort;
        }
        if (next.q && next.q.trim()) {
            params.q = next.q.trim();
        }

        router.get(`/kosbiru/albums/${album.slug}`, params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    return (
        <PublicLayout active="albums">
            <div className="mb-8 border-b border-[#eceef4] pb-6">
                <Link
                    href="/kosbiru/albums"
                    className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#464e73] hover:underline"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke semua album</span>
                </Link>

                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl">
                        <p className="font-script text-2xl font-semibold text-[#5c658a]">Album momen</p>
                        <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#1a1f36] sm:text-4xl">
                            {album.title}
                        </h1>
                        {album.description && (
                            <p className="mt-2 text-sm leading-relaxed text-[#6c7388]">{album.description}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5b6278]">
                        {album.event_date && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e6ef] bg-white px-3 py-1">
                                <Calendar className="h-3.5 w-3.5 text-[#464e73]" />
                                {formatDateId(album.event_date)}
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e6ef] bg-white px-3 py-1">
                            <Image className="h-3.5 w-3.5 text-[#464e73]" />
                            {photo_count} foto
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e6ef] bg-white px-3 py-1">
                            <Video className="h-3.5 w-3.5 text-[#464e73]" />
                            {video_count} video
                        </span>
                    </div>
                </div>
            </div>

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                    {(['all', 'photo', 'video'] as const).map((kind) => {
                        const active = filters.media_type === kind;
                        const label = kind === 'all' ? 'Semua' : kind === 'photo' ? 'Foto' : 'Video';
                        return (
                            <button
                                key={kind}
                                type="button"
                                onClick={() => applyFilters({ media_type: kind })}
                                className={`cursor-pointer rounded-full border px-4 py-1 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                                    active
                                        ? 'border-[#1a1f36] text-[#1a1f36]'
                                        : 'border-[#e3e6ef] text-[#848ba0] hover:border-[#b5bcd1] hover:text-[#1a1f36]'
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            applyFilters({ q: searchText.trim() || null });
                        }}
                        className="relative flex-1 sm:w-56"
                    >
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9097ab]" />
                        <input
                            type="search"
                            value={searchText}
                            onChange={(event) => setSearchText(event.target.value)}
                            placeholder="Cari di album ini..."
                            className="w-full rounded-sm border border-[#e2e5ef] bg-white py-1.5 pr-3 pl-8 text-xs text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                        />
                    </form>

                    <select
                        aria-label="Urutkan waktu"
                        value={filters.sort}
                        onChange={(event) => applyFilters({ sort: event.target.value as 'newest' | 'oldest' })}
                        className="rounded-sm border border-[#e2e5ef] bg-white px-3 py-1.5 text-xs text-[#2b3147] focus:border-[#464e73] focus:outline-none"
                    >
                        <option value="newest">Terbaru</option>
                        <option value="oldest">Terlama</option>
                    </select>
                </div>
            </div>

            <MediaGrid items={media.data} onSelect={setLightboxIndex} showAlbumBadge={false} variant="masonry" />

            <Pagination links={media.links} currentPage={media.current_page} lastPage={media.last_page} />

            <MediaLightbox
                items={media.data}
                activeIndex={lightboxIndex}
                allowDownload={site.allow_download}
                onClose={() => setLightboxIndex(null)}
                onChangeIndex={setLightboxIndex}
            />
        </PublicLayout>
    );
}
