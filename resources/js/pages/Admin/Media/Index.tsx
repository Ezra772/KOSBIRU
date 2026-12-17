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
        <AdminLayout active="media" subtitle="Arsip media" title="Kelola Media">
            <div className="mb-6">
                <BulkUploader albums={albums} />
            </div>

            <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e8f0] bg-white p-4 shadow-[0_2px_10px_rgba(26,31,54,0.03)]">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Filter album"
                        value={filters.album_id ?? ''}
                        onChange={(event) =>
                            applyFilters({
                                album_id: event.target.value ? Number(event.target.value) : null,
                            })
                        }
                        className="rounded-lg border border-[#dce0ec] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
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
                        className="rounded-lg border border-[#dce0ec] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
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
                        className="rounded-lg border border-[#dce0ec] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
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
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9097ab]" />
                    <input
                        type="search"
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                        placeholder="Cari nama file atau caption..."
                        className="w-full rounded-lg border border-[#dce0ec] bg-white py-1.5 pr-3 pl-8 text-xs text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                    />
                </form>
            </section>

            {media.data.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d6dbe8] bg-white px-6 py-14 text-center text-sm text-[#7c8399]">
                    Tidak ada media yang cocok dengan filter ini.
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {media.data.map((item) => (
                        <MediaEditorCard key={item.id} item={item} albums={albums} onDelete={handleDelete} />
                    ))}
                </div>
            )}

            <Pagination links={media.links} currentPage={media.current_page} lastPage={media.last_page} />
        </AdminLayout>
    );
}

function MediaEditorCard({
    item,
    albums,
    onDelete,
}: {
    item: AdminMediaSummary;
    albums: Album[];
    onDelete: (item: AdminMediaSummary) => void;
}) {
    const [localTakenAt, setLocalTakenAt] = useState(() => toDatetimeLocal(item.taken_at));
    const takenAtIso = localDatetimeToIso(localTakenAt);

    return (
        <div className="overflow-hidden rounded-xl border border-[#e5e8f0] bg-white shadow-[0_2px_10px_rgba(26,31,54,0.03)]">
            <div className="relative aspect-[16/10] bg-[#eef1f7]">
                {item.thumb_url ? (
                    <img
                        src={item.thumb_url}
                        alt={item.original_filename}
                        loading="lazy"
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-[#7c8399]">
                        {item.media_type === 'video' ? <Video className="h-6 w-6" /> : 'Menunggu diproses...'}
                    </div>
                )}
                <div className="absolute top-2.5 left-2.5">
                    <StatusBadge status={item.processing_status} />
                </div>
                <span className="absolute top-2.5 right-2.5 rounded-md bg-[#1a1f36]/80 px-2 py-0.5 text-[11px] font-medium text-white">
                    {formatBytes(item.file_size)}
                </span>
            </div>

            <div className="space-y-3 p-4">
                <div>
                    <p className="truncate text-sm font-bold text-[#1a1f36]">{item.original_filename}</p>
                    <p className="text-[11px] text-[#7c8399]">Diunggah {formatDateTimeId(item.created_at)}</p>
                    {item.processing_error && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{item.processing_error}</p>
                    )}
                </div>

                <Form action={`/kosbiru/admin/media/${item.id}`} method="patch" className="space-y-2.5">
                    {({ errors, processing }) => (
                        <>
                            <div>
                                <label className="mb-1 block text-[11px] font-semibold text-[#5b6278]">Album</label>
                                <select
                                    name="album_id"
                                    defaultValue={item.album_id}
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-2.5 py-1.5 text-xs text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                >
                                    {albums.map((album) => (
                                        <option key={album.id} value={album.id}>
                                            {album.title}
                                        </option>
                                    ))}
                                </select>
                                {errors.album_id && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.album_id}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-[11px] font-semibold text-[#5b6278]">Caption</label>
                                <input
                                    type="text"
                                    name="caption"
                                    defaultValue={item.caption ?? ''}
                                    placeholder="Tulis caption..."
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-2.5 py-1.5 text-xs text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                />
                                {errors.caption && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.caption}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-[11px] font-semibold text-[#5b6278]">
                                    Tanggal Momen
                                </label>
                                <input
                                    type="datetime-local"
                                    value={localTakenAt}
                                    onChange={(event) => setLocalTakenAt(event.target.value)}
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-2.5 py-1.5 text-xs text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                />
                                <input type="hidden" name="taken_at" value={takenAtIso} />
                                {errors.taken_at && (
                                    <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.taken_at}</p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="cursor-pointer rounded-md bg-[#464e73] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#353c5c] disabled:opacity-50"
                                >
                                    Simpan
                                </button>

                                <div className="flex items-center gap-1.5">
                                    {item.processing_status === 'failed' && (
                                        <Link
                                            href={`/kosbiru/admin/media/${item.id}/reprocess`}
                                            method="post"
                                            as="button"
                                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#dfe3ee] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2b3147] hover:border-[#464e73]"
                                        >
                                            <RefreshCw className="h-3 w-3" />
                                            <span>Ulangi</span>
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onDelete(item)}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:border-rose-300"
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

function localDatetimeToIso(localValue: string): string {
    if (!localValue) {
        return '';
    }
    const parsed = new Date(localValue);
    if (Number.isNaN(parsed.getTime())) {
        return '';
    }
    return parsed.toISOString();
}
