export type MediaType = 'photo' | 'video';

export type ProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed';

export interface User {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    created_at?: string;
}

export interface SiteSettings {
    allow_download: boolean;
    allow_indexing: boolean;
    welcome_title: string;
    welcome_text: string;
}

export interface SharedPageProps {
    name: string;
    status: string | null;
    auth: {
        user: User | null;
    };
    site: SiteSettings;
    [key: string]: unknown;
}

export interface Album {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    cover_media_id: number | null;
    event_date: string | null;
    created_at: string;
    updated_at: string;
}

export interface AlbumCard {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    event_date: string | null;
    photo_count: number;
    video_count: number;
    media_count: number;
    cover_url: string | null;
}

export interface PublicMediaItem {
    id: number;
    album_id: number;
    album_title: string;
    album_slug: string;
    media_type: MediaType;
    original_filename: string;
    caption: string | null;
    taken_at: string | null;
    created_at: string;
    width: number | null;
    height: number | null;
    duration_sec: number | null;
    file_size: number;
    thumb_url: string;
    stream_url: string;
    download_original_url: string;
    download_compact_url: string;
}

export interface AdminMediaSummary {
    id: number;
    album_id: number;
    album_title: string;
    media_type: MediaType;
    original_filename: string;
    caption: string | null;
    file_size: number;
    duration_sec: number | null;
    processing_status: ProcessingStatus;
    processing_error: string | null;
    taken_at: string | null;
    created_at: string;
    thumb_url: string | null;
    stream_url: string;
}

export interface DashboardStats {
    total_albums: number;
    total_photos: number;
    total_videos: number;
    total_storage_bytes: number;
    pending_count: number;
    processing_count: number;
    ready_count: number;
    failed_count: number;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    page?: number | null;
    active: boolean;
}

export interface Paginator<T> {
    current_page: number;
    data: T[];
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    links: PaginationLink[];
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}
