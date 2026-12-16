import { Form, Link, router } from '@inertiajs/react';
import { RefreshCw, Search, Trash2, Video } from 'lucide-react';
import { useState } from 'react';

import BulkUploader from '../../../components/BulkUploader';
import Pagination from '../../../components/Pagination';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatBytes, formatDateTimeId } from '../../../lib/format';
import type { AdminMediaSummary, Album, MediaType, Paginator, ProcessingStatus } from '../../../types/kosbiru';
import { StatusBadge } from '../Dashboard';

interface AdminMediaFilters {
    album_id: number | null;
    status: ProcessingStatus | null;
    media_type: MediaType | null;
    q: string | null;
    page: number;
}

interface Props {
    media: Paginator<AdminMediaSummary>;
    albums: Album[];
    filters: AdminMediaFilters;
}

export default function AdminMediaIndex({ media, albums, filters }: Props) {
    const [searchText, setSearchText] = useState(filters.q ?? '');

    const applyFilters = (patch: Partial<AdminMediaFilters>) => {
        const next = {
            album_id: patch.album_id !== undefined ? patch.album_id : filters.album_id,
            status: patch.status !== undefined ? patch.status : filters.status,
            media_type: patch.media_type !== undefined ? patch.media_type : filters.media_type,
            q: patch.q !== undefined ? patch.q : filters.q,
        };

        const params: Record<string, string> = {};
        if (next.album_id) {
            params.album_id = String(next.album_id);
        }
        if (next.status) {
            params.status = next.status;
        }
        if (next.media_type) {
            params.media_type = next.media_type;
        }
        if (next.q && next.q.trim()) {
            params.q = next.q.trim();
        }

        router.get('/kosbiru/admin/media', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleDelete = (item: AdminMediaSummary) => {
        if (
            window.confirm(
                `Hapus permanen "${item.original_filename}"? File asli dan thumbnail di storage juga akan dihapus.`,
            )
        ) {
            router.delete(`/kosbiru/admin/media/${item.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout active="media" title="Kelola Media">
            <div className="mb-6">
                <BulkUploader albums={albums} />
            </div>

            <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1a3159] bg-[#0a162b] p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Filter album"
                        value={filters.album_id ?? ''}
                        onChange={(event) =>
                            applyFilters({
                                album_id: event.target.value ? Number(event.target.value) : null,
                            })
                        }
                        className="rounded-xl border border-[#1d345c] bg-[#061021] px-3 py-1.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                    >
                        <option value="">Semua Album</option>
                        {albums.map((album) => (
                            <option key={album.id} value={album.id}>
                                {album.title}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter tipe"
                        value={filters.media_type ?? ''}
                        onChange={(event) =>
                            applyFilters({
                                media_type: (event.target.value as MediaType) || null,
                            })
                        }
                        className="rounded-xl border border-[#1d345c] bg-[#061021] px-3 py-1.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                    >
                        <option value="">Semua Tipe</option>
                        <option value="photo">Foto</option>
                        <option value="video">Video</option>
                    </select>

                    <select
                        aria-label="Filter status"
                        value={filters.status ?? ''}
                        onChange={(event) =>
                            applyFilters({
                                status: (event.target.value as ProcessingStatus) || null,
                            })
                        }
                        className="rounded-xl border border-[#1d345c] bg-[#061021] px-3 py-1.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                    >
                        <option value="">Semua Status</option>
                        <option value="ready">Ready</option>
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="failed">Failed</option>
                    </select>
                </div>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        applyFilters({ q: searchText.trim() || null });
                    }}
                    className="relative w-full sm:w-64"
                >
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6988b8]" />
                    <input
                        type="search"
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                        placeholder="Cari nama file atau caption..."
                        className="w-full rounded-xl border border-[#1d345c] bg-[#061021] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-[#5d7ba8] focus:border-[#38bdf8] focus:outline-none"
                    />
                </form>
            </section>

            {media.data.length === 0 ? (
                <div className="rounded-2xl border border-[#1a3159] bg-[#0a162b] px-6 py-14 text-center text-sm text-[#7e9cc7]">
                    Tidak ada media yang cocok dengan filter ini.
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {media.data.map((item) => (
                        <div key={item.id} className="overflow-hidden rounded-2xl border border-[#1a3159] bg-[#0a162b]">
                            <div className="relative aspect-[16/10] bg-[#0e1f3b]">
                                {item.thumb_url ? (
                                    <img
                                        src={item.thumb_url}
                                        alt={item.original_filename}
                                        loading="lazy"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-xs text-[#6988b8]">
                                        {item.media_type === 'video' ? (
                                            <Video className="h-6 w-6" />
                                        ) : (
                                            'Menunggu diproses...'
                                        )}
                                    </div>
                                )}
                                <div className="absolute top-2.5 left-2.5">
                                    <StatusBadge status={item.processing_status} />
                                </div>
                                <span className="absolute top-2.5 right-2.5 rounded-md bg-[#050b16]/80 px-2 py-0.5 text-[11px] text-[#dbeafe]">
                                    {formatBytes(item.file_size)}
                                </span>
                            </div>

                            <div className="space-y-3 p-4">
                                <div>
                                    <p className="truncate text-sm font-medium text-white">{item.original_filename}</p>
                                    <p className="text-[11px] text-[#7e9cc7]">
                                        Diunggah {formatDateTimeId(item.created_at)}
                                    </p>
                                    {item.processing_error && (
                                        <p className="mt-1 text-[11px] text-rose-300">{item.processing_error}</p>
                                    )}
                                </div>

                                <Form action={`/kosbiru/admin/media/${item.id}`} method="patch" className="space-y-2.5">
                                    {({ processing }) => (
                                        <>
                                            <div>
                                                <label className="mb-1 block text-[11px] text-[#8ba8d4]">Album</label>
                                                <select
                                                    name="album_id"
                                                    defaultValue={item.album_id}
                                                    className="w-full rounded-lg border border-[#1d355e] bg-[#061021] px-2.5 py-1.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                                                >
                                                    {albums.map((album) => (
                                                        <option key={album.id} value={album.id}>
                                                            {album.title}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-[11px] text-[#8ba8d4]">Caption</label>
                                                <input
                                                    type="text"
                                                    name="caption"
                                                    defaultValue={item.caption ?? ''}
                                                    placeholder="Tulis caption..."
                                                    className="w-full rounded-lg border border-[#1d355e] bg-[#061021] px-2.5 py-1.5 text-xs text-white placeholder:text-[#55719c] focus:border-[#38bdf8] focus:outline-none"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-[11px] text-[#8ba8d4]">
                                                    Tanggal Momen
                                                </label>
                                                <input
                                                    type="datetime-local"
                                                    name="taken_at"
                                                    defaultValue={toDatetimeLocal(item.taken_at)}
                                                    className="w-full rounded-lg border border-[#1d355e] bg-[#061021] px-2.5 py-1.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                                                />
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="cursor-pointer rounded-lg bg-[#2563eb] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1d4ed8] disabled:opacity-50"
                                                >
                                                    Simpan
                                                </button>

                                                <div className="flex items-center gap-1.5">
                                                    {item.processing_status === 'failed' && (
                                                        <Link
                                                            href={`/kosbiru/admin/media/${item.id}/reprocess`}
                                                            method="post"
                                                            as="button"
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#244170] bg-[#102240] px-2.5 py-1.5 text-xs font-medium text-[#bae6fd] hover:border-[#38bdf8]"
                                                        >
                                                            <RefreshCw className="h-3 w-3" />
                                                            <span>Ulangi</span>
                                                        </Link>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/30 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:border-rose-400"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </Form>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Pagination links={media.links} currentPage={media.current_page} lastPage={media.last_page} />
        </AdminLayout>
    );
}

function toDatetimeLocal(iso: string | null): string {
    if (!iso) {
        return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return '';
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
        date.getHours(),
    )}:${pad(date.getMinutes())}`;
}
