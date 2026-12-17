import { router } from '@inertiajs/react';
import { CheckCircle2, FileImage, FileVideo, Loader2, UploadCloud, XCircle } from 'lucide-react';
import { useRef, useState } from 'react';

import { formatBytes, getXsrfToken } from '../lib/format';
import type { Album } from '../types/kosbiru';

interface UploadItem {
    id: string;
    file: File;
    progress: number;
    status: 'queued' | 'uploading' | 'done' | 'error';
    error?: string;
}

interface Props {
    albums: Pick<Album, 'id' | 'title'>[];
    defaultAlbumId?: number;
}

const CHUNK_THRESHOLD_BYTES = 8 * 1024 * 1024;
const CHUNK_SIZE_BYTES = 4 * 1024 * 1024;

export default function BulkUploader({ albums, defaultAlbumId }: Props) {
    const [selectedAlbumId, setSelectedAlbumId] = useState<number>(defaultAlbumId || albums[0]?.id || 0);
    const [caption, setCaption] = useState('');
    const [queue, setQueue] = useState<UploadItem[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const addFiles = (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }
        const next: UploadItem[] = Array.from(files).map((file) => ({
            id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
            file,
            progress: 0,
            status: 'queued',
        }));
        setQueue((prev) => [...prev, ...next]);
    };

    const updateItem = (id: string, patch: Partial<UploadItem>) => {
        setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const startUpload = async () => {
        if (!selectedAlbumId || isUploading) {
            return;
        }

        const pending = queue.filter((item) => item.status === 'queued' || item.status === 'error');
        if (pending.length === 0) {
            return;
        }

        setIsUploading(true);
        const xsrf = getXsrfToken();

        for (const item of pending) {
            updateItem(item.id, { status: 'uploading', progress: 0, error: undefined });
            try {
                if (item.file.size > CHUNK_THRESHOLD_BYTES) {
                    await uploadChunked(item, selectedAlbumId, caption, xsrf, (pct) => {
                        updateItem(item.id, { progress: pct });
                    });
                } else {
                    await uploadSingle(item, selectedAlbumId, caption, xsrf, (pct) => {
                        updateItem(item.id, { progress: pct });
                    });
                }
                updateItem(item.id, { status: 'done', progress: 100 });
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Gagal mengunggah file.';
                updateItem(item.id, { status: 'error', error: message });
            }
        }

        setIsUploading(false);
        setCaption('');
        router.reload();
    };

    const clearFinished = () => {
        setQueue((prev) => prev.filter((item) => item.status !== 'done'));
    };

    return (
        <section className="rounded-2xl border border-[#1a3159] bg-[#0a162b] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-white">Unggah Foto &amp; Video</h2>
                    <p className="text-xs text-[#7e9cc7]">
                        Seret banyak file sekaligus. Foto otomatis dikompres ke WebP &amp; video di-transcode ke MP4
                        streaming.
                    </p>
                </div>
                {queue.some((item) => item.status === 'done') && (
                    <button
                        type="button"
                        onClick={clearFinished}
                        className="cursor-pointer text-xs font-medium text-[#7dd3fc] hover:underline"
                    >
                        Bersihkan yang selesai
                    </button>
                )}
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {!defaultAlbumId && albums.length === 0 && (
                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5">
                        <p className="text-xs font-medium text-amber-300">
                            Belum ada album. Buat album dulu sebelum mengunggah foto/video.
                        </p>
                        <button
                            type="button"
                            onClick={() => router.visit('/kosbiru/admin/albums')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25"
                        >
                            Buat Album
                        </button>
                    </div>
                )}
                {!defaultAlbumId && (
                    <div>
                        <label htmlFor="upload-album" className="mb-1.5 block text-xs font-medium text-[#9cb8e3]">
                            Target Album
                        </label>
                        <select
                            id="upload-album"
                            value={selectedAlbumId}
                            onChange={(event) => setSelectedAlbumId(Number(event.target.value))}
                            className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                        >
                            {albums.length === 0 && <option value={0}>Buat album terlebih dahulu</option>}
                            {albums.map((album) => (
                                <option key={album.id} value={album.id}>
                                    {album.title}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div className={defaultAlbumId ? 'sm:col-span-2' : ''}>
                    <label htmlFor="upload-caption" className="mb-1.5 block text-xs font-medium text-[#9cb8e3]">
                        Caption Opsional (berlaku untuk batch ini)
                    </label>
                    <input
                        id="upload-caption"
                        type="text"
                        value={caption}
                        onChange={(event) => setCaption(event.target.value)}
                        placeholder="Misal: Bakar-bakar malam tahun baru..."
                        className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3 py-2 text-sm text-white placeholder:text-[#55719c] focus:border-[#38bdf8] focus:outline-none"
                    />
                </div>
            </div>

            <div
                onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    addFiles(event.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
                    isDragging
                        ? 'border-[#38bdf8] bg-[#10264a]'
                        : 'border-[#274678] bg-[#071224] hover:border-[#38bdf8]/70'
                }`}
            >
                <input
                    ref={inputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = '';
                    }}
                />
                <UploadCloud className="mb-2.5 h-8 w-8 text-[#38bdf8]" />
                <p className="text-sm font-medium text-white">
                    Seret foto atau video ke sini, atau klik untuk memilih file
                </p>
                <p className="mt-1 text-xs text-[#7391be]">
                    Mendukung JPG, PNG, WebP, GIF, MP4, MOV, WebM. Video besar diunggah bertahap (chunked).
                </p>
            </div>

            {queue.length > 0 && (
                <div className="mt-4 space-y-2.5">
                    <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {queue.map((item) => {
                            const isVideo = item.file.type.startsWith('video/');
                            return (
                                <div
                                    key={item.id}
                                    className="rounded-xl border border-[#182e54] bg-[#071122] px-3.5 py-2.5"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            {isVideo ? (
                                                <FileVideo className="h-4 w-4 shrink-0 text-[#38bdf8]" />
                                            ) : (
                                                <FileImage className="h-4 w-4 shrink-0 text-[#60a5fa]" />
                                            )}
                                            <span className="truncate text-xs font-medium text-white">
                                                {item.file.name}
                                            </span>
                                            <span className="shrink-0 text-[11px] text-[#7391be]">
                                                {formatBytes(item.file.size)}
                                            </span>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2 text-xs">
                                            {item.status === 'uploading' && (
                                                <span className="inline-flex items-center gap-1 text-[#7dd3fc]">
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    {item.progress}%
                                                </span>
                                            )}
                                            {item.status === 'done' && (
                                                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                            )}
                                            {item.status === 'error' && (
                                                <span className="inline-flex items-center gap-1 text-rose-400">
                                                    <XCircle className="h-4 w-4" />
                                                    <span>{item.error || 'Gagal'}</span>
                                                </span>
                                            )}
                                            {item.status === 'queued' && <span className="text-[#7e9cc7]">Siap</span>}
                                        </div>
                                    </div>

                                    {(item.status === 'uploading' || item.status === 'done') && (
                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#122444]">
                                            <div
                                                className={`h-full transition-all duration-150 ${
                                                    item.status === 'done' ? 'bg-emerald-400' : 'bg-[#38bdf8]'
                                                }`}
                                                style={{ width: `${item.progress}%` }}
                                            />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-1">
                        <button
                            type="button"
                            onClick={startUpload}
                            disabled={
                                isUploading ||
                                !selectedAlbumId ||
                                !queue.some((i) => i.status === 'queued' || i.status === 'error')
                            }
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
                            <span>
                                {isUploading
                                    ? 'Mengunggah...'
                                    : `Mulai Unggah (${queue.filter((i) => i.status !== 'done').length})`}
                            </span>
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

function uploadSingle(
    item: UploadItem,
    albumId: number,
    caption: string,
    xsrf: string | null,
    onProgress: (percent: number) => void,
): Promise<void> {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('album_id', String(albumId));
        if (caption.trim()) {
            formData.append('caption', caption.trim());
        }
        formData.append('files[]', item.file);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/kosbiru/admin/media', true);
        xhr.setRequestHeader('Accept', 'application/json');
        if (xsrf) {
            xhr.setRequestHeader('X-XSRF-TOKEN', xsrf);
        }

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                onProgress(Math.round((event.loaded / event.total) * 100));
            }
        };

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
            } else {
                reject(new Error(`Server merespons ${xhr.status}`));
            }
        };
        xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah'));
        xhr.send(formData);
    });
}

async function uploadChunked(
    item: UploadItem,
    albumId: number,
    caption: string,
    xsrf: string | null,
    onProgress: (percent: number) => void,
): Promise<void> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };
    if (xsrf) {
        headers['X-XSRF-TOKEN'] = xsrf;
    }

    const initResp = await fetch('/kosbiru/admin/uploads/init', {
        method: 'POST',
        headers,
        body: JSON.stringify({
            album_id: albumId,
            filename: item.file.name,
            total_size: item.file.size,
            mime_type: item.file.type || null,
        }),
    });

    if (!initResp.ok) {
        throw new Error(`Gagal memulai upload (${initResp.status})`);
    }
    const { upload_id } = (await initResp.json()) as { upload_id: string };

    const totalChunks = Math.ceil(item.file.size / CHUNK_SIZE_BYTES);
    for (let index = 0; index < totalChunks; index++) {
        const start = index * CHUNK_SIZE_BYTES;
        const end = Math.min(start + CHUNK_SIZE_BYTES, item.file.size);
        const chunkBlob = item.file.slice(start, end);

        const formData = new FormData();
        formData.append('index', String(index));
        formData.append('chunk', chunkBlob, `part-${index}`);

        const chunkHeaders: Record<string, string> = { Accept: 'application/json' };
        if (xsrf) {
            chunkHeaders['X-XSRF-TOKEN'] = xsrf;
        }

        const chunkResp = await fetch(`/kosbiru/admin/uploads/${upload_id}/chunk`, {
            method: 'POST',
            headers: chunkHeaders,
            body: formData,
        });
        if (!chunkResp.ok) {
            throw new Error(`Gagal mengirim bagian ${index + 1}`);
        }
        onProgress(Math.round(((index + 1) / totalChunks) * 95));
    }

    const completeResp = await fetch(`/kosbiru/admin/uploads/${upload_id}/complete`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            caption: caption.trim() || null,
            total_chunks: totalChunks,
        }),
    });

    if (!completeResp.ok) {
        throw new Error(`Gagal menyelesaikan upload (${completeResp.status})`);
    }
    onProgress(100);
}
