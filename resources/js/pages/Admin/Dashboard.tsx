import { Link, usePoll } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    Clock,
    Cpu,
    FolderOpen,
    FolderPlus,
    HardDrive,
    Image,
    Images,
    Loader2,
    RefreshCw,
    Video,
} from 'lucide-react';

import BulkUploader from '../../components/BulkUploader';
import AdminLayout from '../../layouts/AdminLayout';
import { formatBytes, formatDateTimeId } from '../../lib/format';
import type { AdminMediaSummary, AlbumCard, DashboardStats } from '../../types/kosbiru';

interface Props {
    stats: DashboardStats;
    albums: AlbumCard[];
    recent_media: AdminMediaSummary[];
}

export default function AdminDashboard({ stats, albums, recent_media }: Props) {
    const hasActiveQueue = stats.pending_count > 0 || stats.processing_count > 0;
    usePoll(4000, {}, { keepAlive: false, autoStart: hasActiveQueue });

    const totalQueueItems = stats.ready_count + stats.processing_count + stats.pending_count + stats.failed_count;

    const pct = (count: number) => (totalQueueItems > 0 ? `${(count / totalQueueItems) * 100}%` : '0%');

    return (
        <AdminLayout
            active="dashboard"
            subtitle="Panel pengelola"
            title="Dashboard Kos Biru"
            actions={
                <>
                    <Link
                        href="/kosbiru/admin/albums"
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#dfe3ee] bg-white px-3.5 py-2 text-xs font-semibold text-[#2b3147] transition-colors hover:border-[#464e73] hover:text-[#1a1f36]"
                    >
                        <FolderPlus className="h-3.5 w-3.5 text-[#464e73]" />
                        <span>Kelola Album</span>
                    </Link>
                    <Link
                        href="/kosbiru/admin/media"
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#464e73] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#353c5c]"
                    >
                        <Images className="h-3.5 w-3.5" />
                        <span>Semua Media</span>
                    </Link>
                </>
            }
        >
            {/* 4-Card Summary Strip */}
            <div className="mb-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={<Image className="h-4.5 w-4.5 text-[#464e73]" />}
                    label="Total Foto"
                    value={String(stats.total_photos)}
                    hint={`${stats.ready_count} media siap tampil`}
                />
                <StatCard
                    icon={<Video className="h-4.5 w-4.5 text-[#464e73]" />}
                    label="Total Video"
                    value={String(stats.total_videos)}
                    hint="Otomatis transcode MP4"
                />
                <StatCard
                    icon={<FolderOpen className="h-4.5 w-4.5 text-[#464e73]" />}
                    label="Total Album"
                    value={String(stats.total_albums)}
                    hint="Pengelompokan momen"
                />
                <StatCard
                    icon={<HardDrive className="h-4.5 w-4.5 text-[#464e73]" />}
                    label="Kapasitas File Asli"
                    value={formatBytes(stats.total_storage_bytes)}
                    hint="Total ukuran arsip mentah"
                />
            </div>

            {/* Primary Workspace: Uploader (8 cols) + Queue & Albums Sidebar (4 cols) */}
            <div className="mb-8 grid items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8">
                    <BulkUploader albums={albums} />
                </div>

                <aside className="space-y-5 lg:col-span-4">
                    {/* Media Engine Queue Monitor */}
                    <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)]">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-bold text-[#1a1f36]">Media Engine (Rust)</h2>
                                <p className="text-[11px] text-[#7c8399]">Status antrean pemrosesan</p>
                            </div>
                            <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                    hasActiveQueue
                                        ? 'border-sky-200 bg-sky-50 text-sky-700'
                                        : 'border-[#e5e8f0] bg-[#f7f8fc] text-[#5b6278]'
                                }`}
                            >
                                {hasActiveQueue && <Loader2 className="h-3 w-3 animate-spin" />}
                                {hasActiveQueue ? 'Memproses' : 'Siaga'}
                            </span>
                        </div>

                        {totalQueueItems > 0 && (
                            <div
                                aria-hidden="true"
                                className="mb-3.5 flex h-2 w-full overflow-hidden rounded-full bg-[#eef0f6]"
                            >
                                <div
                                    className="bg-emerald-500 transition-all"
                                    style={{ width: pct(stats.ready_count) }}
                                />
                                <div
                                    className="bg-sky-500 transition-all"
                                    style={{ width: pct(stats.processing_count) }}
                                />
                                <div
                                    className="bg-amber-400 transition-all"
                                    style={{ width: pct(stats.pending_count) }}
                                />
                                <div
                                    className="bg-rose-500 transition-all"
                                    style={{ width: pct(stats.failed_count) }}
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-2.5">
                            <QueueTile
                                href="/kosbiru/admin/media?status=pending"
                                icon={<Clock className="h-3.5 w-3.5 text-amber-600" />}
                                label="Pending"
                                count={stats.pending_count}
                            />
                            <QueueTile
                                href="/kosbiru/admin/media?status=processing"
                                icon={<Cpu className="h-3.5 w-3.5 text-sky-600" />}
                                label="Processing"
                                count={stats.processing_count}
                            />
                            <QueueTile
                                href="/kosbiru/admin/media?status=ready"
                                icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                                label="Ready"
                                count={stats.ready_count}
                            />
                            <QueueTile
                                href="/kosbiru/admin/media?status=failed"
                                icon={<AlertTriangle className="h-3.5 w-3.5 text-rose-600" />}
                                label="Failed"
                                count={stats.failed_count}
                            />
                        </div>
                    </section>

                    {/* Quick Album List */}
                    <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)]">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-[#1a1f36]">Album Terbaru</h2>
                            <Link
                                href="/kosbiru/admin/albums"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#464e73] hover:underline"
                            >
                                <span>Semua</span>
                                <ArrowRight className="h-3 w-3" />
                            </Link>
                        </div>

                        {albums.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-[#dce0ec] bg-[#fafbfe] px-4 py-5 text-center">
                                <p className="text-xs text-[#7c8399]">
                                    Belum ada album. Anda bisa langsung membuatnya saat mengunggah foto.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {albums.slice(0, 5).map((album) => (
                                    <Link
                                        key={album.id}
                                        href={`/kosbiru/admin/albums/${album.id}/edit`}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-[#eef0f6] bg-[#fafbfe] p-2 transition-colors hover:border-[#cfd5e6] hover:bg-white"
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-[#eaedf6]">
                                                {album.cover_url ? (
                                                    <img
                                                        src={album.cover_url}
                                                        alt={album.title}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-[#8e95aa]">
                                                        <FolderOpen className="h-4 w-4" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-[#1a1f36]">
                                                    {album.title}
                                                </p>
                                                <p className="text-[11px] text-[#7c8399]">
                                                    {album.photo_count} foto &bull; {album.video_count} video
                                                </p>
                                            </div>
                                        </div>
                                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9ba1b4]" />
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                </aside>
            </div>

            {/* Recent Uploads Table */}
            <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)] sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-bold text-[#1a1f36]">Unggahan Terbaru</h2>
                        <p className="text-xs text-[#7c8399]">12 file terakhir yang masuk ke penyimpanan Kos Biru</p>
                    </div>
                    <Link href="/kosbiru/admin/media" className="text-xs font-semibold text-[#464e73] hover:underline">
                        Lihat semua
                    </Link>
                </div>

                {recent_media.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#dce0ec] bg-[#fafbfe] py-10 text-center text-sm text-[#7c8399]">
                        Belum ada media yang diunggah.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#eef0f6] text-[11px] font-semibold tracking-wider text-[#7c8399] uppercase">
                                    <th className="pb-3 pr-3">File</th>
                                    <th className="pb-3 pr-3">Album</th>
                                    <th className="pb-3 pr-3">Ukuran</th>
                                    <th className="pb-3 pr-3">Status</th>
                                    <th className="pb-3 pr-3">Waktu</th>
                                    <th className="pb-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f0f2f7]">
                                {recent_media.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-[#fafbfe]">
                                        <td className="py-3 pr-3">
                                            <div className="flex items-center gap-3">
                                                {item.thumb_url ? (
                                                    <img
                                                        src={item.thumb_url}
                                                        alt={item.original_filename}
                                                        className="h-10 w-10 shrink-0 rounded-md object-cover"
                                                    />
                                                ) : (
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#eef1f8] text-[#5c658a]">
                                                        {item.media_type === 'video' ? (
                                                            <Video className="h-4 w-4" />
                                                        ) : (
                                                            <Image className="h-4 w-4" />
                                                        )}
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="max-w-[210px] truncate font-semibold text-[#1a1f36]">
                                                        {item.original_filename}
                                                    </p>
                                                    {item.processing_error ? (
                                                        <p className="max-w-[240px] truncate text-[11px] text-rose-600">
                                                            {item.processing_error}
                                                        </p>
                                                    ) : (
                                                        item.caption && (
                                                            <p className="max-w-[240px] truncate text-[11px] text-[#7c8399]">
                                                                {item.caption}
                                                            </p>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 pr-3">
                                            <Link
                                                href={`/kosbiru/admin/albums/${item.album_id}/edit`}
                                                className="inline-flex rounded bg-[#f2f4fa] px-2 py-0.5 text-[11px] font-medium text-[#464e73] hover:bg-[#e7ebf6]"
                                            >
                                                {item.album_title}
                                            </Link>
                                        </td>
                                        <td className="py-3 pr-3 font-medium text-[#5b6278] tabular-nums">
                                            {formatBytes(item.file_size)}
                                        </td>
                                        <td className="py-3 pr-3">
                                            <StatusBadge status={item.processing_status} />
                                        </td>
                                        <td className="py-3 pr-3 text-[#7c8399]">
                                            {formatDateTimeId(item.created_at)}
                                        </td>
                                        <td className="py-3 text-right">
                                            {item.processing_status === 'failed' && (
                                                <Link
                                                    href={`/kosbiru/admin/media/${item.id}/reprocess`}
                                                    method="post"
                                                    as="button"
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#dfe3ee] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2b3147] transition-colors hover:border-[#464e73]"
                                                >
                                                    <RefreshCw className="h-3 w-3" />
                                                    <span>Proses Ulang</span>
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </AdminLayout>
    );
}

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
    return (
        <div className="rounded-xl border border-[#e5e8f0] bg-white p-4.5 shadow-[0_2px_10px_rgba(26,31,54,0.03)]">
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#6c7388]">{label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f2f4fa]">{icon}</span>
            </div>
            <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#1a1f36] tabular-nums">{value}</p>
            <p className="mt-1 text-[11px] text-[#8a91a6]">{hint}</p>
        </div>
    );
}

function QueueTile({
    href,
    icon,
    label,
    count,
}: {
    href: string;
    icon: React.ReactNode;
    label: string;
    count: number;
}) {
    return (
        <Link
            href={href}
            className="flex items-center justify-between rounded-lg border border-[#eef0f6] bg-[#fafbfe] px-3 py-2.5 transition-colors hover:border-[#cfd5e6] hover:bg-white"
        >
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#5b6278]">
                {icon}
                <span>{label}</span>
            </div>
            <span className="text-sm font-bold text-[#1a1f36] tabular-nums">{count}</span>
        </Link>
    );
}

export function StatusBadge({ status }: { status: AdminMediaSummary['processing_status'] }) {
    const map = {
        pending: 'border-amber-200 bg-amber-50 text-amber-800',
        processing: 'border-sky-200 bg-sky-50 text-sky-800',
        ready: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        failed: 'border-rose-200 bg-rose-50 text-rose-800',
    } as const;

    return (
        <span
            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${map[status]}`}
        >
            {status}
        </span>
    );
}
