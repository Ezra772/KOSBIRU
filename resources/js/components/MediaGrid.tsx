import { Link } from '@inertiajs/react';
import { Film, Play } from 'lucide-react';

import { formatDateId, formatDuration } from '../lib/format';
import type { PublicMediaItem } from '../types/kosbiru';

interface Props {
    items: PublicMediaItem[];
    onSelect: (index: number) => void;
    showAlbumBadge?: boolean;
    variant?: 'grid' | 'masonry';
}

export default function MediaGrid({ items, onSelect, showAlbumBadge = true, variant = 'masonry' }: Props) {
    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#ebedf4] bg-[#fafbfe] px-6 py-16 text-center">
                <Film className="mb-3 h-8 w-8 text-[#9ca3b8]" />
                <p className="text-base font-semibold text-[#1a1f36]">Belum ada momen di sini</p>
                <p className="mt-1 text-xs text-[#7d8499]">Coba ubah filter pencarian atau pilih album lain.</p>
            </div>
        );
    }

    if (variant === 'masonry') {
        return (
            <div className="columns-2 gap-3 sm:columns-3 sm:gap-3.5 lg:columns-4">
                {items.map((item, index) => {
                    const aspectRatio =
                        item.width && item.height && item.width > 0 && item.height > 0
                            ? `${item.width} / ${item.height}`
                            : '4 / 3';

                    return (
                        <MediaCard
                            key={item.id}
                            item={item}
                            index={index}
                            aspectRatio={aspectRatio}
                            className="mb-3 break-inside-avoid sm:mb-3.5"
                            showAlbumBadge={showAlbumBadge}
                            onSelect={onSelect}
                        />
                    );
                })}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item, index) => (
                <MediaCard
                    key={item.id}
                    item={item}
                    index={index}
                    aspectRatio="16 / 10"
                    showAlbumBadge={showAlbumBadge}
                    onSelect={onSelect}
                />
            ))}
        </div>
    );
}

function MediaCard({
    item,
    index,
    aspectRatio,
    className = '',
    showAlbumBadge,
    onSelect,
}: {
    item: PublicMediaItem;
    index: number;
    aspectRatio: string;
    className?: string;
    showAlbumBadge: boolean;
    onSelect: (index: number) => void;
}) {
    return (
        <article
            className={`group relative overflow-hidden rounded-md bg-[#f1f3f8] shadow-[0_2px_10px_rgba(26,31,54,0.06)] transition-shadow duration-200 hover:shadow-[0_12px_28px_-8px_rgba(26,31,54,0.2)] ${className}`}
        >
            <button
                type="button"
                onClick={() => onSelect(index)}
                className="relative block w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#464e73]"
            >
                <div style={{ aspectRatio }} className="w-full overflow-hidden bg-[#eef1f7]">
                    <img
                        src={item.thumb_url}
                        alt={item.caption || item.original_filename}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                </div>

                {item.media_type === 'video' && (
                    <>
                        <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-[#1a1f36]/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                            <Play className="h-2.5 w-2.5 fill-current" />
                            <span>{formatDuration(item.duration_sec)}</span>
                        </span>
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1a1f36] shadow-md transition-transform duration-200 group-hover:scale-110">
                                <Play className="ml-0.5 h-4 w-4 fill-current" />
                            </span>
                        </span>
                    </>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f1322]/85 via-[#0f1322]/40 to-transparent px-3 pt-8 pb-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    {item.caption && <p className="line-clamp-2 text-xs font-medium text-white">{item.caption}</p>}
                    <p className="mt-0.5 text-[10px] text-white/80">{formatDateId(item.taken_at || item.created_at)}</p>
                </div>
            </button>

            {showAlbumBadge && item.album_slug && (
                <Link
                    href={`/kosbiru/albums/${item.album_slug}`}
                    className="absolute top-2 left-2 z-10 rounded bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#1a1f36] opacity-0 shadow-xs backdrop-blur-xs transition-opacity group-hover:opacity-100 hover:bg-white"
                >
                    {item.album_title}
                </Link>
            )}
        </article>
    );
}
