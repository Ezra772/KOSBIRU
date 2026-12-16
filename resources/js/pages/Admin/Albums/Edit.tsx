import { Form, Link, router } from '@inertiajs/react';
import { ArrowLeft, Check, Star, Trash2, Video } from 'lucide-react';
import { useState } from 'react';

import BulkUploader from '../../../components/BulkUploader';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatBytes } from '../../../lib/format';
import type { AdminMediaSummary, Album } from '../../../types/kosbiru';
import { StatusBadge } from '../Dashboard';

interface Props {
    album: Album;
    items: AdminMediaSummary[];
    all_albums: Album[];
}

export default function AdminAlbumEdit({ album, items, all_albums }: Props) {
    const [coverId, setCoverId] = useState<string>(album.cover_media_id ? String(album.cover_media_id) : '');

    const handleDeleteMedia = (item: AdminMediaSummary) => {
        if (window.confirm(`Hapus permanen "${item.original_filename}"?`)) {
            router.delete(`/kosbiru/admin/media/${item.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout active="albums" title={`Edit Album: ${album.title}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
                <Link
                    href="/kosbiru/admin/albums"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7dd3fc] hover:underline"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke Daftar Album</span>
                </Link>
                <Link href={`/kosbiru/albums/${album.slug}`} className="text-xs font-medium text-[#9ec0ee] hover:text-white">
                    Lihat halaman publik →
                </Link>
            </div>

            <div className="mb-8 grid gap-6 lg:grid-cols-3">
                <section className="rounded-2xl border border-[#1a3159] bg-[#0a162b] p-5 lg:col-span-1">
                    <h2 className="mb-4 text-base font-semibold text-white">Informasi Album</h2>

                    <Form action={`/kosbiru/admin/albums/${album.id}`} method="put" className="space-y-4">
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
                                        defaultValue={album.title}
                                        required
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                    />
                                    {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
                                </div>

                                <div>
                                    <label
                                        htmlFor="event_date"
                                        className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                    >
                                        Tanggal Acara
                                    </label>
                                    <input
                                        id="event_date"
                                        name="event_date"
                                        type="date"
                                        defaultValue={album.event_date ?? ''}
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="description"
                                        className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                    >
                                        Deskripsi
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        rows={3}
                                        defaultValue={album.description ?? ''}
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="cover_media_id"
                                        className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                    >
                                        Sampul Album (Cover)
                                    </label>
                                    <select
                                        id="cover_media_id"
                                        name="cover_media_id"
                                        value={coverId}
                                        onChange={(event) => setCoverId(event.target.value)}
                                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                    >
                                        <option value="">Otomatis (media terbaru)</option>
                                        {items.map((item) => (
                                            <option key={item.id} value={item.id}>
                                                #{item.id} — {item.caption || item.original_filename}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.cover_media_id && (
                                        <p className="mt-1 text-xs text-rose-400">{errors.cover_media_id}</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full cursor-pointer rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </>
                        )}
                    </Form>
                </section>

                <div className="lg:col-span-2">
                    <BulkUploader albums={all_albums} defaultAlbumId={album.id} />
                </div>
            </div>

            <section className="rounded-2xl border border-[#1a3159] bg-[#0a162b] p-5">
                <h2 className="mb-4 text-base font-semibold text-white">Media dalam Album ({items.length})</h2>

                {items.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#7e9cc7]">
                        Belum ada media di album ini. Unggah foto atau video di atas.
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => {
                            const isCover = String(item.id) === coverId;
                            return (
                                <div
                                    key={item.id}
                                    className="overflow-hidden rounded-xl border border-[#1b325c] bg-[#071122]"
                                >
                                    <div className="relative aspect-[16/10] bg-[#0e1f3b]">
                                        {item.thumb_url ? (
                                            <img
                                                src={item.thumb_url}
                                                alt={item.original_filename}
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
                                        <div className="absolute top-2 left-2">
                                            <StatusBadge status={item.processing_status} />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setCoverId(String(item.id))}
                                            title="Pilih sebagai cover (lalu klik Simpan Perubahan)"
                                            className={`absolute top-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                                                isCover
                                                    ? 'bg-[#2563eb] text-white'
                                                    : 'bg-[#061021]/80 text-[#cbd5e1] hover:bg-[#142c54]'
                                            }`}
                                        >
                                            {isCover ? <Check className="h-3 w-3" /> : <Star className="h-3 w-3" />}
                                            <span>{isCover ? 'Cover' : 'Jadikan Cover'}</span>
                                        </button>
                                    </div>

                                    <div className="space-y-2.5 p-3">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="truncate font-medium text-white">
                                                {item.original_filename}
                                            </span>
                                            <span className="shrink-0 text-[#7391be]">
                                                {formatBytes(item.file_size)}
                                            </span>
                                        </div>

                                        <Form action={`/kosbiru/admin/media/${item.id}`} method="patch" className="space-y-2">
                                            {({ processing }) => (
                                                <>
                                                    <input
                                                        type="text"
                                                        name="caption"
                                                        defaultValue={item.caption ?? ''}
                                                        placeholder="Tambah caption..."
                                                        className="w-full rounded-lg border border-[#1d355e] bg-[#0a162b] px-2.5 py-1.5 text-xs text-white placeholder:text-[#55719c] focus:border-[#38bdf8] focus:outline-none"
                                                    />
                                                    <div className="flex items-center justify-between gap-2">
                                                        <button
                                                            type="submit"
                                                            disabled={processing}
                                                            className="cursor-pointer rounded-lg border border-[#244170] bg-[#102240] px-2.5 py-1 text-[11px] font-medium text-[#dbeafe] hover:border-[#38bdf8]"
                                                        >
                                                            Simpan Caption
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteMedia(item)}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/30 px-2.5 py-1 text-[11px] font-medium text-rose-200 hover:border-rose-400"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                            <span>Hapus</span>
                                                        </button>
                                                    </div>
                                                </>
                                            )}
                                        </Form>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </AdminLayout>
    );
}
