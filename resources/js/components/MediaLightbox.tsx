import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { formatBytes, formatDateTimeId, formatDuration } from '../lib/format';
import type { PublicMediaItem } from '../types/kosbiru';

interface Props {
    items: PublicMediaItem[];
    activeIndex: number | null;
    allowDownload: boolean;
    onClose: () => void;
    onChangeIndex: (index: number) => void;
}

export default function MediaLightbox({ items, activeIndex, allowDownload, onClose, onChangeIndex }: Props) {
    const [showDownloadMenu, setShowDownloadMenu] = useState(false);
    const touchStartX = useRef<number | null>(null);
    const touchStartY = useRef<number | null>(null);

    const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
    const item = isOpen ? items[activeIndex] : null;
    const hasPrev = isOpen && activeIndex > 0;
    const hasNext = isOpen && activeIndex < items.length - 1;

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            } else if (event.key === 'ArrowLeft' && hasPrev) {
                setShowDownloadMenu(false);
                onChangeIndex(activeIndex - 1);
            } else if (event.key === 'ArrowRight' && hasNext) {
                setShowDownloadMenu(false);
                onChangeIndex(activeIndex + 1);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, activeIndex, hasPrev, hasNext, onClose, onChangeIndex]);

    useEffect(() => {
        setShowDownloadMenu(false);
    }, [activeIndex]);

    if (!item || activeIndex === null) {
        return null;
    }

    const goPrev = () => {
        if (hasPrev) {
            onChangeIndex(activeIndex - 1);
        }
    };

    const goNext = () => {
        if (hasNext) {
            onChangeIndex(activeIndex + 1);
        }
    };

    const handleTouchStart = (event: React.TouchEvent) => {
        const touch = event.touches[0];
        touchStartX.current = touch.clientX;
        touchStartY.current = touch.clientY;
    };

    const handleTouchEnd = (event: React.TouchEvent) => {
        if (touchStartX.current === null || touchStartY.current === null) {
            return;
        }
        const touch = event.changedTouches[0];
        const dx = touch.clientX - touchStartX.current;
        const dy = touch.clientY - touchStartY.current;
        touchStartX.current = null;
        touchStartY.current = null;

        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            if (dx > 0) {
                goPrev();
            } else {
                goNext();
            }
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={item.caption || item.original_filename}
            className="fixed inset-0 z-50 flex flex-col bg-[#040914]/96 backdrop-blur-md"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
        >
            <div className="flex items-center justify-between gap-3 border-b border-[#182c4d]/80 px-4 py-3 sm:px-6">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#8db0df]">
                        {item.album_slug && (
                            <Link
                                href={`/kosbiru/albums/${item.album_slug}`}
                                onClick={onClose}
                                className="truncate font-medium text-[#7dd3fc] hover:underline"
                            >
                                {item.album_title}
                            </Link>
                        )}
                        <span>•</span>
                        <span>
                            {activeIndex + 1} / {items.length}
                        </span>
                    </div>
                    <p className="truncate text-sm font-medium text-white">{item.caption || item.original_filename}</p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup pratinjau"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#223d69] bg-[#0c1a31] text-white transition-colors hover:border-[#38bdf8]"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center p-2 sm:p-6">
                {hasPrev && (
                    <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Sebelumnya"
                        className="absolute left-4 z-20 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#244170] bg-[#0a172c]/85 text-white transition-colors hover:border-[#38bdf8] sm:flex"
                    >
                        <ChevronLeft className="h-6 w-6" />
                    </button>
                )}

                {item.media_type === 'video' ? (
                    <video
                        key={item.id}
                        src={item.stream_url}
                        poster={item.thumb_url}
                        controls
                        playsInline
                        preload="metadata"
                        autoPlay
                        className="max-h-full max-w-full rounded-xl bg-black shadow-2xl"
                    />
                ) : (
                    <img
                        key={item.id}
                        src={item.stream_url}
                        alt={item.caption || item.original_filename}
                        className="max-h-full max-w-full rounded-xl object-contain shadow-2xl select-none"
                    />
                )}

                {hasNext && (
                    <button
                        type="button"
                        onClick={goNext}
                        aria-label="Berikutnya"
                        className="absolute right-4 z-20 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#244170] bg-[#0a172c]/85 text-white transition-colors hover:border-[#38bdf8] sm:flex"
                    >
                        <ChevronRight className="h-6 w-6" />
                    </button>
                )}
            </div>

            <div className="border-t border-[#182c4d]/80 bg-[#071122]/95 px-4 py-3 sm:px-6">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 text-xs text-[#90add6]">
                        {item.caption && <p className="mb-0.5 text-sm text-white">{item.caption}</p>}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>{formatDateTimeId(item.taken_at || item.created_at)}</span>
                            {item.width && item.height && (
                                <span>
                                    {item.width}×{item.height}
                                </span>
                            )}
                            {item.media_type === 'video' && item.duration_sec !== null && (
                                <span>{formatDuration(item.duration_sec)}</span>
                            )}
                            <span>Asli {formatBytes(item.file_size)}</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 sm:hidden">
                            <button
                                type="button"
                                onClick={goPrev}
                                disabled={!hasPrev}
                                aria-label="Sebelumnya"
                                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#223c68] bg-[#0e1f3b] text-white disabled:opacity-35"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={goNext}
                                disabled={!hasNext}
                                aria-label="Berikutnya"
                                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#223c68] bg-[#0e1f3b] text-white disabled:opacity-35"
                            >
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        </div>

                        {allowDownload && (
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowDownloadMenu((open) => !open)}
                                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#2563eb] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1d4ed8]"
                                >
                                    <Download className="h-4 w-4" />
                                    <span>Unduh</span>
                                </button>

                                {showDownloadMenu && (
                                    <div className="absolute right-0 bottom-12 z-30 w-56 overflow-hidden rounded-xl border border-[#234070] bg-[#0b1930] shadow-2xl">
                                        <a
                                            href={item.download_original_url}
                                            className="block border-b border-[#182e52] px-4 py-2.5 text-sm text-white transition-colors hover:bg-[#13294d]"
                                        >
                                            <span className="block font-medium">Versi Asli</span>
                                            <span className="text-xs text-[#89a7d4]">
                                                Kualitas penuh ({formatBytes(item.file_size)})
                                            </span>
                                        </a>
                                        <a
                                            href={item.download_compact_url}
                                            className="block px-4 py-2.5 text-sm text-white transition-colors hover:bg-[#13294d]"
                                        >
                                            <span className="block font-medium">Hemat Kuota</span>
                                            <span className="text-xs text-[#89a7d4]">
                                                {item.media_type === 'video' ? 'MP4 terkompresi' : 'WebP ringan'}
                                            </span>
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
