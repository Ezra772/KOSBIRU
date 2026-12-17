import { Form, Link, router } from '@inertiajs/react';
import { Calendar, FolderOpen, FolderPlus, Pencil, Trash2 } from 'lucide-react';

import AdminLayout from '../../../layouts/AdminLayout';
import { formatDateId } from '../../../lib/format';
import type { AlbumCard } from '../../../types/kosbiru';

interface Props {
    albums: AlbumCard[];
}

export default function AdminAlbumsIndex({ albums }: Props) {
    const handleDelete = (album: AlbumCard) => {
        if (
            window.confirm(
                `Hapus album "${album.title}"? Seluruh foto dan video di dalamnya juga akan dihapus permanen.`,
            )
        ) {
            router.delete(`/kosbiru/admin/albums/${album.id}`);
        }
    };

    return (
        <AdminLayout active="albums" subtitle="Arsip momen" title="Kelola Album">
            <div className="grid items-start gap-6 lg:grid-cols-3">
                <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)] lg:col-span-1">
                    <div className="mb-4 flex items-center gap-2">
                        <FolderPlus className="h-4.5 w-4.5 text-[#464e73]" />
                        <h2 className="text-base font-bold text-[#1a1f36]">Buat Album Baru</h2>
                    </div>

                    <Form action="/kosbiru/admin/albums" method="post" resetOnSuccess className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label
                                        htmlFor="title"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Judul Album
                                    </label>
                                    <input
                                        id="title"
                                        name="title"
                                        type="text"
                                        required
                                        placeholder="Misal: Liburan 2026"
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.title && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.title}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="event_date"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Tanggal Acara (Opsional)
                                    </label>
                                    <input
                                        id="event_date"
                                        name="event_date"
                                        type="date"
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.event_date && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.event_date}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="description"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Deskripsi Singkat
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        rows={3}
                                        placeholder="Cerita singkat tentang momen ini..."
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.description && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.description}</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full cursor-pointer rounded-lg bg-[#464e73] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#353c5c] disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Album'}
                                </button>
                            </>
                        )}
                    </Form>
                </section>

                <section className="space-y-3 lg:col-span-2">
                    {albums.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#d6dbe8] bg-white px-6 py-14 text-center text-sm text-[#7c8399]">
                            Belum ada album. Buat album pertama di panel sebelah kiri.
                        </div>
                    ) : (
                        albums.map((album) => (
                            <div
                                key={album.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e5e8f0] bg-white p-4 shadow-[0_2px_10px_rgba(26,31,54,0.03)]"
                            >
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-[#f1f3f8]">
                                        {album.cover_url ? (
                                            <img
                                                src={album.cover_url}
                                                alt={album.title}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-[#9ba1b4]">
                                                <FolderOpen className="h-5 w-5" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <Link
                                            href={`/kosbiru/admin/albums/${album.id}/edit`}
                                            className="block truncate text-lg font-bold text-[#1a1f36] hover:text-[#464e73]"
                                        >
                                            {album.title}
                                        </Link>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7c8399]">
                                            <span>{album.photo_count} foto</span>
                                            <span>{album.video_count} video</span>
                                            {album.event_date && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Calendar className="h-3 w-3" />
                                                    {formatDateId(album.event_date)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Link
                                        href={`/kosbiru/admin/albums/${album.id}/edit`}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe3ee] bg-white px-3 py-1.5 text-xs font-semibold text-[#2b3147] transition-colors hover:border-[#464e73]"
                                    >
                                        <Pencil className="h-3.5 w-3.5 text-[#464e73]" />
                                        <span>Kelola</span>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(album)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>Hapus</span>
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
