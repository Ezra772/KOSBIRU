import { Link } from '@inertiajs/react';
import { Calendar, FolderOpen, Image, Video } from 'lucide-react';

import PublicLayout from '../../layouts/PublicLayout';
import { formatDateId } from '../../lib/format';
import type { AlbumCard } from '../../types/kosbiru';

interface Props {
    albums: AlbumCard[];
}

export default function AlbumsIndex({ albums }: Props) {
    return (
        <PublicLayout active="albums">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-[#eceef4] pb-6">
                <div>
                    <p className="font-script text-2xl font-semibold text-[#5c658a]">Kumpulan momen</p>
                    <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#1a1f36] sm:text-4xl">
                        Album Kos Biru
                    </h1>
                    <p className="mt-1.5 text-sm text-[#7c8399]">
                        Semua cerita yang dikelompokkan berdasarkan acara dan perjalanan circle.
                    </p>
                </div>
                <span className="rounded-full border border-[#e3e6ef] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#6c7388] uppercase">
                    {albums.length} Album
                </span>
            </div>

            {albums.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#ebedf4] bg-[#fafbfe] px-6 py-16 text-center">
                    <FolderOpen className="mb-3 h-8 w-8 text-[#9ca3b8]" />
                    <p className="text-base font-semibold text-[#1a1f36]">Belum ada album</p>
                    <p className="mt-1 text-sm text-[#7d8499]">Album akan muncul setelah Admin menambahkan momen.</p>
                </div>
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {albums.map((album) => (
                        <Link
                            key={album.id}
                            href={`/kosbiru/albums/${album.slug}`}
                            prefetch
                            className="group overflow-hidden rounded-lg border border-[#eceef4] bg-white shadow-[0_4px_18px_-8px_rgba(26,31,54,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfd5e6] hover:shadow-[0_14px_30px_-10px_rgba(26,31,54,0.18)]"
                        >
                            <div className="aspect-[16/10] w-full overflow-hidden bg-[#f1f3f8]">
                                {album.cover_url ? (
                                    <img
                                        src={album.cover_url}
                                        alt={album.title}
                                        loading="lazy"
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[#b3b9cc]">
                                        <FolderOpen className="h-8 w-8" />
                                    </div>
                                )}
                            </div>
                            <div className="p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-lg font-bold text-[#1a1f36] group-hover:text-[#464e73]">
                                        {album.title}
                                    </h2>
                                    {album.event_date && (
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#f4f6fb] px-2 py-0.5 text-[11px] font-medium text-[#5d647b]">
                                            <Calendar className="h-3 w-3" />
                                            {formatDateId(album.event_date)}
                                        </span>
                                    )}
                                </div>
                                {album.description && (
                                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#72798e]">
                                        {album.description}
                                    </p>
                                )}
                                <div className="mt-3 flex items-center gap-4 text-xs text-[#7c8399]">
                                    <span className="inline-flex items-center gap-1">
                                        <Image className="h-3.5 w-3.5 text-[#464e73]" />
                                        {album.photo_count} foto
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                        <Video className="h-3.5 w-3.5 text-[#464e73]" />
                                        {album.video_count} video
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </PublicLayout>
    );
}
