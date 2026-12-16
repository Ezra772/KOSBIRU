use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use serde::Serialize;

use crate::http::handlers::gallery::load_album_cards;
use crate::models::{Album, MediaItem, MediaType, ProcessingStatus};

#[derive(Serialize)]
pub struct DashboardStats {
    pub total_albums: u64,
    pub total_photos: u64,
    pub total_videos: u64,
    pub total_storage_bytes: i64,
    pub pending_count: u64,
    pub processing_count: u64,
    pub ready_count: u64,
    pub failed_count: u64,
}

#[derive(Serialize)]
pub struct AdminMediaSummary {
    pub id: u64,
    pub album_id: u64,
    pub album_title: String,
    pub media_type: MediaType,
    pub original_filename: String,
    pub caption: Option<String>,
    pub file_size: i64,
    pub duration_sec: Option<i32>,
    pub processing_status: ProcessingStatus,
    pub processing_error: Option<String>,
    pub taken_at: Option<laravel::time::Timestamp>,
    pub created_at: laravel::time::Timestamp,
    pub thumb_url: Option<String>,
    pub stream_url: String,
}

#[laravel::auth::page(home)]
pub async fn show() -> laravel::Result<Page> {
    let total_albums = Album::query().count().await?;
    let total_photos = MediaItem::query()
        .filter(MediaItem::media_type.eq(MediaType::Photo))
        .count()
        .await?;
    let total_videos = MediaItem::query()
        .filter(MediaItem::media_type.eq(MediaType::Video))
        .count()
        .await?;
    let total_storage_bytes = MediaItem::query().sum::<i64>(MediaItem::file_size).await?.unwrap_or(0);

    let pending_count = MediaItem::query()
        .filter(MediaItem::processing_status.eq(ProcessingStatus::Pending))
        .count()
        .await?;
    let processing_count = MediaItem::query()
        .filter(MediaItem::processing_status.eq(ProcessingStatus::Processing))
        .count()
        .await?;
    let ready_count = MediaItem::query()
        .filter(MediaItem::processing_status.eq(ProcessingStatus::Ready))
        .count()
        .await?;
    let failed_count = MediaItem::query()
        .filter(MediaItem::processing_status.eq(ProcessingStatus::Failed))
        .count()
        .await?;

    let stats = DashboardStats {
        total_albums,
        total_photos,
        total_videos,
        total_storage_bytes,
        pending_count,
        processing_count,
        ready_count,
        failed_count,
    };

    let albums = load_album_cards(true).await?;
    let album_titles: HashMap<u64, String> = albums.iter().map(|a| (a.id, a.title.clone())).collect();

    let recent_media: Vec<AdminMediaSummary> = MediaItem::query()
        .order_by(MediaItem::id.desc())
        .limit(12)
        .get()
        .await?
        .into_iter()
        .map(|item| to_admin_summary(item, &album_titles))
        .collect();

    Ok(inertia::render(
        "Admin/Dashboard",
        props! {
            stats,
            albums,
            recent_media,
        },
    ))
}

pub fn to_admin_summary(item: MediaItem, album_titles: &HashMap<u64, String>) -> AdminMediaSummary {
    let id = item.id;
    let thumb_url = item
        .thumbnail_path
        .as_ref()
        .map(|_| format!("/kosbiru/media/{id}/thumb"));

    AdminMediaSummary {
        id,
        album_id: item.album_id,
        album_title: album_titles
            .get(&item.album_id)
            .cloned()
            .unwrap_or_else(|| "Album".to_owned()),
        media_type: item.media_type,
        original_filename: item.original_filename,
        caption: item.caption,
        file_size: item.file_size,
        duration_sec: item.duration_sec,
        processing_status: item.processing_status,
        processing_error: item.processing_error,
        taken_at: item.taken_at,
        created_at: item.created_at,
        thumb_url,
        stream_url: format!("/kosbiru/media/{id}/stream"),
    }
}
