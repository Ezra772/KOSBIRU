import { Link, router, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';

import MediaGrid from '../../components/MediaGrid';
import MediaLightbox from '../../components/MediaLightbox';
import Pagination from '../../components/Pagination';
import PublicLayout from '../../layouts/PublicLayout';
import type { Album, AlbumCard, Paginator, PublicMediaItem, SharedPageProps } from '../../types/kosbiru';

interface GalleryFilters {
    album: string | null;
    media_type: 'all' | 'photo' | 'video';
    sort: 'newest' | 'oldest';
    q: string | null;
    page: number;
}

interface Props {
    albums: AlbumCard[];
    media: Paginator<PublicMediaItem>;
    highlights: PublicMediaItem[];
    filters: GalleryFilters;
    selected_album: Album | null;
    total_media_count: number;
    since_year: number;
}

const COLLAGE_SLOTS = [
    'md:col-start-4 md:col-span-5 md:row-start-1 md:row-span-4 aspect-[16/10] md:aspect-auto',
    'md:col-start-9 md:col-span-3 md:row-start-2 md:row-span-3 aspect-square md:aspect-auto',
    'md:col-start-1 md:col-span-3 md:row-start-3 md:row-span-4 aspect-square md:aspect-auto',
    'md:col-start-4 md:col-span-2 md:row-start-5 md:row-span-3 aspect-square md:aspect-auto',
    'md:col-start-6 md:col-span-4 md:row-start-5 md:row-span-4 aspect-[16/10] md:aspect-auto',
    'md:col-start-10 md:col-span-3 md:row-start-4 md:row-span-5 aspect-[3/4] md:aspect-auto',
] as const;

export default function GalleryIndex({
    albums,
    media,
    highlights,
    filters,
    selected_album,
    total_media_count,
    since_year,
}: Props) {
    const { site } = usePage<SharedPageProps>().props;
    const [searchText, setSearchText] = useState(filters.q ?? '');
    const [lightboxItems, setLightboxItems] = useState<PublicMediaItem[]>(media.data);
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    useEffect(() => {
        setSearchText(filters.q ?? '');
    }, [filters.q]);

    const applyFilters = (patch: Partial<GalleryFilters>) => {
        const next = {
            album: patch.album !== undefined ? patch.album : filters.album,
            media_type: patch.media_type ?? filters.media_type,
            sort: patch.sort ?? filters.sort,
            q: patch.q !== undefined ? patch.q : filters.q,
        };

        const params: Record<string, string> = {};
        if (next.album) {
            params.album = next.album;
        }
        if (next.media_type && next.media_type !== 'all') {
            params.media_type = next.media_type;
        }
        if (next.sort && next.sort !== 'newest') {
            params.sort = next.sort;
        }
        if (next.q && next.q.trim()) {
            params.q = next.q.trim();
        }

        router.get('/kosbiru/', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const openGridLightbox = (index: number) => {
        setLightboxItems(media.data);
        setLightboxIndex(index);
    };

    const openCollageLightbox = (index: number) => {
        setLightboxItems(highlights);
        setLightboxIndex(index);
    };

    return (
        <PublicLayout active={filters.media_type === 'video' ? 'video' : 'gallery'}>
            {/* Centered Editorial Hero */}
            <section className="mx-auto max-w-2xl pt-2 text-center sm:pt-6">
                <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-[#1a1f36] sm:text-5xl">
                    Mengabadikan <span className="font-script text-[1.24em] font-semibold text-[#565f85]">Cerita</span>{' '}
                    {site.welcome_title || 'Kos Biru'}
                </h1>

                <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#7c8399] sm:text-sm">
                    {site.welcome_text}
                </p>
            </section>

            {/* Clean 6-Photo Asymmetric Collage */}
            {highlights.length > 0 && (
                <section aria-label="Kolase momen pilihan" className="mx-auto mt-10 max-w-3xl sm:mt-12">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:auto-rows-[42px] md:grid-cols-12 md:gap-3">
                        {highlights.slice(0, 6).map((item, idx) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => openCollageLightbox(idx)}
                                className={`group relative cursor-pointer overflow-hidden rounded-md bg-[#f1f3f8] shadow-[0_10px_26px_-10px_rgba(24,31,56,0.22)] transition-transform duration-300 hover:z-20 hover:scale-[1.025] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#464e73] ${
                                    COLLAGE_SLOTS[idx] ?? ''
                                }`}
                            >
                                <img
                                    src={item.thumb_url}
                                    alt={item.caption || item.original_filename}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* Editorial Two-Column Story Section */}
            <section
                id="tentang-circle"
                className="mx-auto mt-16 max-w-4xl border-b border-[#eceef4] pb-14 sm:mt-20 sm:pb-16"
            >
                <div className="grid items-start gap-8 md:grid-cols-12">
                    <div className="md:col-span-5">
                        <p className="font-script text-xl font-semibold text-[#5c658a] sm:text-2xl">Cerita kami</p>
                        <h2 className="mt-0.5 text-2xl leading-snug font-extrabold tracking-tight text-[#1a1f36] sm:text-3xl">
                            Menyimpan jejak
                            <br />
                            circle {site.welcome_title || 'Kos Biru'}
                        </h2>
                        <p className="mt-3 text-[11px] font-medium text-[#8a91a6]">
                            {total_media_count} foto &amp; video tersimpan sejak {since_year}
                        </p>
                    </div>

                    <div className="md:col-span-7">
                        <p className="text-xs leading-relaxed text-[#6c7388] sm:text-sm">
                            Berawal dari kumpul-kumpul dan perjalanan bareng satu circle, kini jadi tempat berlabuh
                            semua tawa, malam begadang, dan masa-masa tak terlupakan. Setiap foto dan video diarsipkan
                            rapi per album agar mudah dibuka kembali kapan saja oleh seluruh anggota circle.
                        </p>

                        <div className="mt-5">
                            <Link
                                href="/kosbiru/albums"
                                prefetch
                                className="inline-block rounded-sm bg-[#464e73] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#343b59]"
                            >
                                Jelajahi album
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Gallery Section */}
            <section id="galeri" className="mt-14 sm:mt-16">
                <div className="text-center">
                    <p className="font-script text-xl font-semibold text-[#5c658a] sm:text-2xl">Momen spesial</p>
                    <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#1a1f36] sm:text-3xl">
                        Galeri kenangan untuk kita semua
                    </h2>
                </div>

                {/* Centered Uppercase Pill Tabs matching mockup */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                    <button
                        type="button"
                        onClick={() => applyFilters({ album: null, media_type: 'all', q: null })}
                        className={`cursor-pointer rounded-full border px-4 py-1 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                            !filters.album && filters.media_type === 'all' && !filters.q
                                ? 'border-[#1a1f36] text-[#1a1f36]'
                                : 'border-[#e3e6ef] text-[#848ba0] hover:border-[#b5bcd1] hover:text-[#1a1f36]'
                        }`}
                    >
                        Semua
                    </button>

                    {albums.slice(0, 6).map((album) => {
                        const isSelected = filters.album === album.slug;
                        return (
                            <button
                                key={album.id}
                                type="button"
                                onClick={() => applyFilters({ album: isSelected ? null : album.slug })}
                                className={`cursor-pointer rounded-full border px-4 py-1 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                                    isSelected
                                        ? 'border-[#1a1f36] text-[#1a1f36]'
                                        : 'border-[#e3e6ef] text-[#848ba0] hover:border-[#b5bcd1] hover:text-[#1a1f36]'
                                }`}
                            >
                                {album.title}
                            </button>
                        );
                    })}
                </div>

                {/* Subtle Secondary Filter Bar */}
                <div className="mt-5 mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(['all', 'photo', 'video'] as const).map((kind) => {
                            const active = filters.media_type === kind;
                            const label = kind === 'all' ? 'Semua tipe' : kind === 'photo' ? 'Foto' : 'Video';
                            return (
                                <button
                                    key={kind}
                                    type="button"
                                    onClick={() => applyFilters({ media_type: kind })}
                                    className={`cursor-pointer rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                                        active
                                            ? 'bg-[#464e73] text-white'
                                            : 'border border-[#e4e7f0] bg-white text-[#6c7388] hover:text-[#1a1f36]'
                                    }`}
                                >
                                    {label}
                                </button>
                            );
                        })}

                        {selected_album && (
                            <span className="rounded-sm bg-[#f2f4f9] px-2.5 py-1 text-xs font-medium text-[#464e73]">
                                Album: {selected_album.title}
                            </span>
                        )}
                    </div>

                    <div className="flex w-full items-center gap-2 sm:w-auto">
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                applyFilters({ q: searchText.trim() || null });
                            }}
                            className="relative flex-1 sm:w-52"
                        >
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9097ab]" />
                            <input
                                type="search"
                                value={searchText}
                                onChange={(event) => setSearchText(event.target.value)}
                                placeholder="Cari caption..."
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

                <MediaGrid items={media.data} onSelect={openGridLightbox} variant="masonry" />

                <Pagination links={media.links} currentPage={media.current_page} lastPage={media.last_page} />
            </section>

            <MediaLightbox
                items={lightboxItems}
                activeIndex={lightboxIndex}
                allowDownload={site.allow_download}
                onClose={() => setLightboxIndex(null)}
                onChangeIndex={setLightboxIndex}
            />
        </PublicLayout>
    );
}
