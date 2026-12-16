import { Link, usePoll } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Clock, Cpu, FolderOpen, HardDrive, Image, RefreshCw, Video } from 'lucide-react';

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

    return (
        <AdminLayout active="dashboard" title="Dashboard CMS">
            <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={<Image className="h-5 w-5 text-[#60a5fa]" />}
                    label="Total Foto"
                    value={String(stats.total_photos)}
                />
                <StatCard
                    icon={<Video className="h-5 w-5 text-[#38bdf8]" />}
                    label="Total Video"
                    value={String(stats.total_videos)}
                />
                <StatCard
                    icon={<FolderOpen className="h-5 w-5 text-[#93c5fd]" />}
                    label="Total Album"
                    value={String(stats.total_albums)}
                />
                <StatCard
                    icon={<HardDrive className="h-5 w-5 text-[#7dd3fc]" />}
                    label="Kapasitas File Asli"
                    value={formatBytes(stats.total_storage_bytes)}
                />
            </div>

            <div className="mb-6 rounded-2xl border border-[#1a3159] bg-[#0a162b] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-white">Status Antrean Media Engine (Rust)</h2>
                    <Link href="/kosbiru/admin/media" className="text-xs font-medium text-[#7dd3fc] hover:underline">
                        Kelola semua media
                    </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <QueuePill
                        icon={<Clock className="h-4 w-4 text-amber-300" />}
                        label="Pending"
                        count={stats.pending_count}
                    />
                    <QueuePill
                        icon={<Cpu className="h-4 w-4 text-sky-300" />}
                        label="Processing"
                        count={stats.processing_count}
                    />
                    <QueuePill
                        icon={<CheckCircle2 className="h-4 w-4 text-emerald-300" />}
                        label="Ready"
                        count={stats.ready_count}
                    />
                    <QueuePill
                        icon={<AlertTriangle className="h-4 w-4 text-rose-300" />}
                        label="Failed"
                        count={stats.failed_count}
                    />
                </div>
            </div>

            <div className="mb-8">
                <BulkUploader albums={albums} />
            </div>

            <section className="rounded-2xl border border-[#1a3159] bg-[#0a162b] p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-white">Unggahan Terbaru</h2>
                    <Link href="/kosbiru/admin/media" className="text-xs font-medium text-[#7dd3fc] hover:underline">
                        Lihat semua
                    </Link>
                </div>

                {recent_media.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#7b99c4]">Belum ada media yang diunggah.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-[#162a4c] text-[#7c9ac6]">
                                    <th className="pb-2.5 font-medium">File</th>
                                    <th className="pb-2.5 font-medium">Album</th>
                                    <th className="pb-2.5 font-medium">Ukuran</th>
                                    <th className="pb-2.5 font-medium">Status</th>
                                    <th className="pb-2.5 font-medium">Waktu</th>
                                    <th className="pb-2.5 text-right font-medium">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#132544]">
                                {recent_media.map((item) => (
                                    <tr key={item.id}>
                                        <td className="py-3 pr-3">
                                            <div className="flex items-center gap-2.5">
                                                {item.thumb_url ? (
                                                    <img
                                                        src={item.thumb_url}
                                                        alt={item.original_filename}
                                                        className="h-9 w-9 rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#102240] text-[#5779ad]">
                                                        {item.media_type === 'video' ? (
                                                            <Video className="h-4 w-4" />
                                                        ) : (
                                                            <Image className="h-4 w-4" />
                                                        )}
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="max-w-[180px] truncate font-medium text-white">
                                                        {item.original_filename}
                                                    </p>
                                                    {item.processing_error && (
                                                        <p className="max-w-[220px] truncate text-[11px] text-rose-300">
                                                            {item.processing_error}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 pr-3 text-[#a7c2eb]">{item.album_title}</td>
                                        <td className="py-3 pr-3 text-[#8ba8d4]">{formatBytes(item.file_size)}</td>
                                        <td className="py-3 pr-3">
                                            <StatusBadge status={item.processing_status} />
                                        </td>
                                        <td className="py-3 pr-3 text-[#7e9cc7]">
                                            {formatDateTimeId(item.created_at)}
                                        </td>
                                        <td className="py-3 text-right">
                                            {item.processing_status === 'failed' && (
                                                <Link
                                                    href={`/kosbiru/admin/media/${item.id}/reprocess`}
                                                    method="post"
                                                    as="button"
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#244170] bg-[#102240] px-2.5 py-1 text-[11px] font-medium text-[#bae6fd] hover:border-[#38bdf8]"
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

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="rounded-2xl border border-[#1a3159] bg-[#0a162b] p-4">
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#84a4d4]">{label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#102240]">{icon}</span>
            </div>
            <p className="mt-2 font-serif text-3xl text-white">{value}</p>
        </div>
    );
}

function QueuePill({ icon, label, count }: { icon: React.ReactNode; label: string; count: number }) {
    return (
        <div className="flex items-center justify-between rounded-xl border border-[#172c50] bg-[#071122] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-[#a5c0e8]">
                {icon}
                <span>{label}</span>
            </div>
            <span className="text-sm font-semibold text-white">{count}</span>
        </div>
    );
}

export function StatusBadge({ status }: { status: AdminMediaSummary['processing_status'] }) {
    const map = {
        pending: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
        processing: 'border-sky-500/30 bg-sky-500/10 text-sky-200',
        ready: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
        failed: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
    } as const;

    return (
        <span
            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${map[status]}`}
        >
            {status}
        </span>
    );
}
