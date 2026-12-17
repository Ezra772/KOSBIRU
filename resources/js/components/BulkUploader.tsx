import { Link, router } from '@inertiajs/react';
import { CheckCircle2, FileImage, FileVideo, FolderPlus, Loader2, UploadCloud, X, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { formatBytes, getCsrfHeaders } from '../lib/format';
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

const NEW_ALBUM_OPTION = 'new';
const CHUNK_THRESHOLD_BYTES = 8 * 1024 * 1024;
const CHUNK_SIZE_BYTES = 4 * 1024 * 1024;

export default function BulkUploader({ albums, defaultAlbumId }: Props) {
    const [albumSelection, setAlbumSelection] = useState<string>(() => {
        if (defaultAlbumId) {
            return String(defaultAlbumId);
        }
        return albums[0] ? String(albums[0].id) : NEW_ALBUM_OPTION;
    });
    const [newAlbumTitle, setNewAlbumTitle] = useState('');
    const [albumError, setAlbumError] = useState<string | null>(null);
    const [caption, setCaption] = useState('');
    const [queue, setQueue] = useState<UploadItem[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const newAlbumInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (defaultAlbumId) {
            setAlbumSelection(String(defaultAlbumId));
            return;
        }
        if (albumSelection === NEW_ALBUM_OPTION) {
            return;
        }
        const selectedId = Number(albumSelection);
        if (!albums.some((album) => album.id === selectedId)) {
            setAlbumSelection(albums[0] ? String(albums[0].id) : NEW_ALBUM_OPTION);
        }
    }, [albums, defaultAlbumId, albumSelection]);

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

    const removeItem = (id: string) => {
        setQueue((prev) => prev.filter((item) => item.id !== id));
    };

    const updateItem = (id: string, patch: Partial<UploadItem>) => {
        setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const resolveTargetAlbumId = async (): Promise<number | null> => {
        if (defaultAlbumId) {
            return defaultAlbumId;
        }

        if (albumSelection !== NEW_ALBUM_OPTION) {
            const id = Number(albumSelection);
            if (id > 0) {
                return id;
            }
        }

        const trimmedTitle = newAlbumTitle.trim();
        if (!trimmedTitle) {
            setAlbumError('Masukkan nama album baru terlebih dahulu.');
            newAlbumInputRef.current?.focus();
            return null;
        }

        const response = await fetch('/kosbiru/admin/albums', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...getCsrfHeaders(),
            },
            body: JSON.stringify({ title: trimmedTitle }),
        });

        if (!response.ok) {
            const message = await parseFetchError(response, 'Gagal membuat album baru');
            setAlbumError(message);
            newAlbumInputRef.current?.focus();
            return null;
        }

        const payload = (await response.json()) as { album?: { id?: number } };
        const createdId = payload.album?.id;
        if (!createdId) {
            setAlbumError('Album gagal dibuat. Coba lagi lewat menu Album.');
            return null;
        }

        setAlbumError(null);
        setNewAlbumTitle('');
        setAlbumSelection(String(createdId));
        return createdId;
    };

    const startUpload = async () => {
        if (isUploading) {
            return;
        }

        const pending = queue.filter((item) => item.status === 'queued' || item.status === 'error');
        if (pending.length === 0) {
            return;
        }

        setAlbumError(null);
        setIsUploading(true);

        let targetAlbumId: number | null = null;
        try {
            targetAlbumId = await resolveTargetAlbumId();
        } catch (err) {
            setAlbumError(err instanceof Error ? err.message : 'Gagal menyiapkan album tujuan.');
            setIsUploading(false);
            return;
        }

        if (!targetAlbumId) {
            setIsUploading(false);
            return;
        }

        let anySuccess = false;
        for (const item of pending) {
            updateItem(item.id, { status: 'uploading', progress: 0, error: undefined });
            try {
                if (item.file.size > CHUNK_THRESHOLD_BYTES) {
                    await uploadChunked(item, targetAlbumId, caption, (pct) => {
                        updateItem(item.id, { progress: pct });
                    });
                } else {
                    await uploadSingle(item, targetAlbumId, caption, (pct) => {
                        updateItem(item.id, { progress: pct });
                    });
                }
                updateItem(item.id, { status: 'done', progress: 100 });
                anySuccess = true;
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Gagal mengunggah file.';
                updateItem(item.id, { status: 'error', error: message });
            }
        }

        setIsUploading(false);
        if (anySuccess) {
            setCaption('');
            router.reload();
        }
    };

    const clearFinished = () => {
        setQueue((prev) => prev.filter((item) => item.status !== 'done'));
    };

    const isCreatingAlbum = !defaultAlbumId && albumSelection === NEW_ALBUM_OPTION;
    const pendingCount = queue.filter((i) => i.status === 'queued' || i.status === 'error').length;

    return (
        <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-bold text-[#1a1f36]">Unggah Foto &amp; Video</h2>
                    <p className="mt-0.5 text-xs text-[#7c8399]">
                        Seret banyak file sekaligus. Foto dikompres otomatis ke WebP dan video di-transcode ke MP4.
                    </p>
                </div>
                {queue.some((item) => item.status === 'done') && (
                    <button
                        type="button"
                        onClick={clearFinished}
                        className="cursor-pointer text-xs font-semibold text-[#464e73] hover:underline"
                    >
                        Bersihkan yang selesai
                    </button>
                )}
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {!defaultAlbumId && (
                    <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label htmlFor="upload-album" className="block text-xs font-semibold text-[#4a5168]">
                                Target Album
                            </label>
                            <Link
                                href="/kosbiru/admin/albums"
                                className="text-[11px] font-medium text-[#464e73] hover:underline"
                            >
                                Kelola album
                            </Link>
                        </div>
                        <select
                            id="upload-album"
                            value={albumSelection}
                            onChange={(event) => {
                                setAlbumSelection(event.target.value);
                                setAlbumError(null);
                            }}
                            disabled={isUploading}
                            className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none disabled:bg-[#f4f6fb] disabled:opacity-70"
                        >
                            {albums.map((album) => (
                                <option key={album.id} value={String(album.id)}>
                                    {album.title}
                                </option>
                            ))}
                            <option value={NEW_ALBUM_OPTION}>+ Buat album baru...</option>
                        </select>
                    </div>
                )}

                <div className={defaultAlbumId ? 'sm:col-span-2' : ''}>
                    <label htmlFor="upload-caption" className="mb-1.5 block text-xs font-semibold text-[#4a5168]">
                        Caption Opsional (berlaku untuk batch ini)
                    </label>
                    <input
                        id="upload-caption"
                        type="text"
                        value={caption}
                        onChange={(event) => setCaption(event.target.value)}
                        disabled={isUploading}
                        placeholder="Misal: Bakar-bakar sebelum pulang..."
                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none disabled:bg-[#f4f6fb] disabled:opacity-70"
                    />
                </div>

                {isCreatingAlbum && (
                    <div className="sm:col-span-2">
                        <label htmlFor="upload-new-album" className="mb-1.5 block text-xs font-semibold text-[#4a5168]">
                            <span className="inline-flex items-center gap-1.5">
                                <FolderPlus className="h-3.5 w-3.5 text-[#464e73]" />
                                Nama Album Baru
                            </span>
                        </label>
                        <input
                            ref={newAlbumInputRef}
                            id="upload-new-album"
                            type="text"
                            value={newAlbumTitle}
                            onChange={(event) => {
                                setNewAlbumTitle(event.target.value);
                                if (albumError) {
                                    setAlbumError(null);
                                }
                            }}
                            disabled={isUploading}
                            placeholder={
                                albums.length === 0
                                    ? 'Belum ada album — ketik nama album baru, misal: Bakar-Bakar Kos'
                                    : 'Ketik nama album baru...'
                            }
                            className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none disabled:bg-[#f4f6fb] disabled:opacity-70"
                        />
                        {albumError ? (
                            <p className="mt-1.5 text-xs font-medium text-rose-600">{albumError}</p>
                        ) : (
                            albums.length === 0 && (
                                <p className="mt-1.5 text-[11px] text-[#7c8399]">
                                    Album baru akan dibuat otomatis sebelum foto diunggah.
                                </p>
                            )
                        )}
                    </div>
                )}

                {!isCreatingAlbum && albumError && (
                    <p className="text-xs font-medium text-rose-600 sm:col-span-2">{albumError}</p>
                )}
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
                        ? 'border-[#464e73] bg-[#eef1f8]'
                        : 'border-[#d3d8e6] bg-[#fafbfe] hover:border-[#464e73]/70 hover:bg-[#f4f6fb]'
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
                <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#eaedf6] text-[#464e73]">
                    <UploadCloud className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-[#1a1f36]">
                    Seret foto atau video ke sini, atau klik untuk memilih file
                </p>
                <p className="mt-1 text-xs text-[#7c8399]">
                    Mendukung JPG, PNG, WebP, GIF, MP4, MOV, WebM. Video besar diunggah bertahap (chunked).
                </p>
            </div>

            {queue.length > 0 && (
                <div className="mt-4 space-y-3">
                    <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {queue.map((item) => {
                            const isVideo = item.file.type.startsWith('video/');
                            return (
                                <div
                                    key={item.id}
                                    className="rounded-lg border border-[#e6e9f2] bg-[#fafbfe] px-3.5 py-2.5"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            {isVideo ? (
                                                <FileVideo className="h-4 w-4 shrink-0 text-[#464e73]" />
                                            ) : (
                                                <FileImage className="h-4 w-4 shrink-0 text-[#5c658a]" />
                                            )}
                                            <span className="truncate text-xs font-semibold text-[#1a1f36]">
                                                {item.file.name}
                                            </span>
                                            <span className="shrink-0 text-[11px] text-[#7c8399]">
                                                {formatBytes(item.file.size)}
                                            </span>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2 text-xs">
                                            {item.status === 'uploading' && (
                                                <span className="inline-flex items-center gap-1 font-medium text-[#464e73]">
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    {item.progress}%
                                                </span>
                                            )}
                                            {item.status === 'done' && (
                                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                            )}
                                            {item.status === 'error' && (
                                                <span className="inline-flex max-w-[240px] items-center gap-1 font-medium text-rose-600">
                                                    <XCircle className="h-4 w-4 shrink-0" />
                                                    <span className="truncate" title={item.error || 'Gagal'}>
                                                        {item.error || 'Gagal'}
                                                    </span>
                                                </span>
                                            )}
                                            {item.status === 'queued' && (
                                                <span className="font-medium text-[#7c8399]">Siap</span>
                                            )}
                                            {!isUploading && item.status !== 'done' && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(item.id)}
                                                    aria-label={`Hapus ${item.file.name} dari antrean`}
                                                    className="cursor-pointer rounded p-0.5 text-[#8c93a8] transition-colors hover:bg-[#e8ebf4] hover:text-[#1a1f36]"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {(item.status === 'uploading' || item.status === 'done') && (
                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e6e9f2]">
                                            <div
                                                className={`h-full transition-all duration-150 ${
                                                    item.status === 'done' ? 'bg-emerald-500' : 'bg-[#464e73]'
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
                            disabled={isUploading || pendingCount === 0}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#464e73] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#353c5c] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isUploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            <span>{isUploading ? 'Mengunggah...' : `Mulai Unggah (${pendingCount})`}</span>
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
        xhr.withCredentials = true;
        xhr.setRequestHeader('Accept', 'application/json');

        for (const [headerName, headerValue] of Object.entries(getCsrfHeaders())) {
            xhr.setRequestHeader(headerName, headerValue);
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
                reject(new Error(extractErrorMessage(xhr.responseText, `Server merespons ${xhr.status}`)));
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
    onProgress: (percent: number) => void,
): Promise<void> {
    const jsonHeaders: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...getCsrfHeaders(),
    };

    const initResp = await fetch('/kosbiru/admin/uploads/init', {
        method: 'POST',
        credentials: 'same-origin',
        headers: jsonHeaders,
        body: JSON.stringify({
            album_id: albumId,
            filename: item.file.name,
            total_size: item.file.size,
            mime_type: item.file.type || null,
        }),
    });

    if (!initResp.ok) {
        throw new Error(await parseFetchError(initResp, `Gagal memulai upload (${initResp.status})`));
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

        const chunkResp = await fetch(`/kosbiru/admin/uploads/${upload_id}/chunk`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                ...getCsrfHeaders(),
            },
            body: formData,
        });
        if (!chunkResp.ok) {
            throw new Error(await parseFetchError(chunkResp, `Gagal mengirim bagian ${index + 1}`));
        }
        onProgress(Math.round(((index + 1) / totalChunks) * 95));
    }

    const completeResp = await fetch(`/kosbiru/admin/uploads/${upload_id}/complete`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: jsonHeaders,
        body: JSON.stringify({
            caption: caption.trim() || null,
            total_chunks: totalChunks,
        }),
    });

    if (!completeResp.ok) {
        throw new Error(await parseFetchError(completeResp, `Gagal menyelesaikan upload (${completeResp.status})`));
    }
    onProgress(100);
}

async function parseFetchError(response: Response, fallback: string): Promise<string> {
    try {
        const text = await response.text();
        return extractErrorMessage(text, fallback);
    } catch {
        return fallback;
    }
}

function extractErrorMessage(bodyText: string, fallback: string): string {
    if (!bodyText) {
        return fallback;
    }
    try {
        const parsed = JSON.parse(bodyText) as {
            message?: string;
            errors?: Record<string, string[] | string>;
        };
        if (parsed.errors) {
            const firstKey = Object.keys(parsed.errors)[0];
            if (firstKey) {
                const value = parsed.errors[firstKey];
                if (Array.isArray(value) && value[0]) {
                    return value[0];
                }
                if (typeof value === 'string' && value) {
                    return value;
                }
            }
        }
        if (parsed.message) {
            return parsed.message;
        }
    } catch {
        // Ignore non-JSON error bodies and return fallback.
    }
    return fallback;
}
