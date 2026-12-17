import { Form, Link, router } from '@inertiajs/react';
import { ArrowLeft, Check, Star, Trash2, Video } from 'lucide-react';
import { useEffect, useState } from 'react';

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

    useEffect(() => {
        setCoverId(album.cover_media_id ? String(album.cover_media_id) : '');
    }, [album.cover_media_id]);

    const handleDeleteMedia = (item: AdminMediaSummary) => {
        if (window.confirm(`Hapus permanen "${item.original_filename}"?`)) {
            router.delete(`/kosbiru/admin/media/${item.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout
            active="albums"
            subtitle="Detail album"
            title={album.title}
            actions={
                <>
                    <Link
                        href="/kosbiru/admin/albums"
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#dfe3ee] bg-white px-3 py-1.5 text-xs font-semibold text-[#2b3147] hover:border-[#464e73]"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Daftar Album</span>
                    </Link>
                    <Link
                        href={`/kosbiru/albums/${album.slug}`}
                        className="rounded-md bg-[#464e73] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#353c5c]"
                    >
                        Lihat halaman publik →
                    </Link>
                </>
            }
        >
            <div className="mb-8 grid items-start gap-6 lg:grid-cols-3">
                <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)] lg:col-span-1">
                    <h2 className="mb-4 text-base font-bold text-[#1a1f36]">Informasi Album</h2>

                    <Form action={`/kosbiru/admin/albums/${album.id}`} method="put" className="space-y-4">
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
                                        defaultValue={album.title}
                                        required
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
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
                                        Tanggal Acara
                                    </label>
                                    <input
                                        id="event_date"
                                        name="event_date"
                                        type="date"
                                        defaultValue={album.event_date ?? ''}
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="description"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Deskripsi
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        rows={3}
                                        defaultValue={album.description ?? ''}
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="cover_media_id"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Sampul Album (Cover)
                                    </label>
                                    <select
                                        id="cover_media_id"
                                        name="cover_media_id"
                                        value={coverId}
                                        onChange={(event) => setCoverId(event.target.value)}
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                    >
                                        <option value="">Otomatis (media terbaru)</option>
                                        {items.map((item) => (
                                            <option key={item.id} value={item.id}>
                                                #{item.id} — {item.caption || item.original_filename}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.cover_media_id && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">
                                            {errors.cover_media_id}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full cursor-pointer rounded-lg bg-[#464e73] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#353c5c] disabled:opacity-50"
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

            <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)]">
                <h2 className="mb-4 text-base font-bold text-[#1a1f36]">Media dalam Album ({items.length})</h2>

                {items.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#7c8399]">
                        Belum ada media di album ini. Unggah foto atau video di atas.
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => {
                            const isCover = String(item.id) === coverId;
                            return (
                                <div
                                    key={item.id}
                                    className="overflow-hidden rounded-xl border border-[#e5e8f0] bg-[#fafbfe]"
                                >
                                    <div className="relative aspect-[16/10] bg-[#eef1f7]">
                                        {item.thumb_url ? (
                                            <img
                                                src={item.thumb_url}
                                                alt={item.original_filename}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-xs text-[#7c8399]">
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
                                            className={`absolute top-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold shadow-xs ${
                                                isCover
                                                    ? 'bg-[#464e73] text-white'
                                                    : 'bg-white/90 text-[#1a1f36] hover:bg-white'
                                            }`}
                                        >
                                            {isCover ? <Check className="h-3 w-3" /> : <Star className="h-3 w-3" />}
                                            <span>{isCover ? 'Cover' : 'Jadikan Cover'}</span>
                                        </button>
                                    </div>

                                    <div className="space-y-2.5 p-3">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="truncate font-semibold text-[#1a1f36]">
                                                {item.original_filename}
                                            </span>
                                            <span className="shrink-0 text-[#7c8399]">
                                                {formatBytes(item.file_size)}
                                            </span>
                                        </div>

                                        <Form
                                            action={`/kosbiru/admin/media/${item.id}`}
                                            method="patch"
                                            className="space-y-2"
                                        >
                                            {({ processing }) => (
                                                <>
                                                    <input
                                                        type="text"
                                                        name="caption"
                                                        defaultValue={item.caption ?? ''}
                                                        placeholder="Tambah caption..."
                                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-2.5 py-1.5 text-xs text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                                    />
                                                    <div className="flex items-center justify-between gap-2">
                                                        <button
                                                            type="submit"
                                                            disabled={processing}
                                                            className="cursor-pointer rounded-md border border-[#dfe3ee] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2b3147] hover:border-[#464e73]"
                                                        >
                                                            Simpan Caption
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteMedia(item)}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:border-rose-300"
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
