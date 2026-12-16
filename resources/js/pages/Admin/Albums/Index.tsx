import { Form, Link, router } from '@inertiajs/react';
import { Calendar, FolderPlus, Pencil, Trash2 } from 'lucide-react';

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
        <AdminLayout active="albums" title="Kelola Album">
            <div className="grid gap-6 lg:grid-cols-3">
                <section className="rounded-2xl border border-[#1a3159] bg-[#0a162b] p-5 lg:col-span-1">
                    <div className="mb-4 flex items-center gap-2">
                        <FolderPlus className="h-4.5 w-4.5 text-[#38bdf8]" />
                        <h2 className="text-base font-semibold text-white">Buat Album Baru</h2>
                    </div>

                    <Form action="/kosbiru/admin/albums" method="post" resetOnSuccess className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="title" className="mb-1.5 block text-xs font-medium text-[#9cb8e3]">
                                        Judul Album
                                    </label>
                                    <input
                                        id="title"
                                        name="title"
                                        type="text"
                                        required
                                        placeholder="Misal: Liburan 2026"
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white placeholder:text-[#4e6994] focus:border-[#38bdf8] focus:outline-none"
                                    />
                                    {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
                                </div>

                                <div>
                                    <label
                                        htmlFor="event_date"
                                        className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                    >
                                        Tanggal Acara (Opsional)
                                    </label>
                                    <input
                                        id="event_date"
                                        name="event_date"
                                        type="date"
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                    />
                                    {errors.event_date && (
                                        <p className="mt-1 text-xs text-rose-400">{errors.event_date}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="description"
                                        className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                    >
                                        Deskripsi Singkat
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        rows={3}
                                        placeholder="Cerita singkat tentang momen ini..."
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white placeholder:text-[#4e6994] focus:border-[#38bdf8] focus:outline-none"
                                    />
                                    {errors.description && (
                                        <p className="mt-1 text-xs text-rose-400">{errors.description}</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full cursor-pointer rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Album'}
                                </button>
                            </>
                        )}
                    </Form>
                </section>

                <section className="space-y-3 lg:col-span-2">
                    {albums.length === 0 ? (
                        <div className="rounded-2xl border border-[#1a3159] bg-[#0a162b] px-6 py-14 text-center text-sm text-[#7e9cc7]">
                            Belum ada album. Buat album pertama di panel sebelah kiri.
                        </div>
                    ) : (
                        albums.map((album) => (
                            <div
                                key={album.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1a3159] bg-[#0a162b] p-4"
                            >
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#0e1f3b]">
                                        {album.cover_url ? (
                                            <img
                                                src={album.cover_url}
                                                alt={album.title}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : null}
                                    </div>
                                    <div className="min-w-0">
                                        <Link
                                            href={`/kosbiru/admin/albums/${album.id}/edit`}
                                            className="block truncate font-serif text-xl text-white hover:text-[#7dd3fc]"
                                        >
                                            {album.title}
                                        </Link>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7e9cc7]">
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
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#244170] bg-[#0f213d] px-3 py-1.5 text-xs font-medium text-[#dbeafe] transition-colors hover:border-[#38bdf8]"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        <span>Kelola</span>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(album)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-200 transition-colors hover:border-rose-400"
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
