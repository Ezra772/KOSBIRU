use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::http::handlers::gallery::{
    MediaTypeFilter, SortOrder, apply_public_head, load_album_cards, to_public_media,
};
use crate::models::{Album, MediaItem, MediaType, ProcessingStatus, SiteSettings};

#[laravel::query]
#[derive(Serialize)]
pub struct AlbumShowFilters {
    #[default = MediaTypeFilter::All]
    pub media_type: MediaTypeFilter,
    #[default = SortOrder::Newest]
    pub sort: SortOrder,
    #[validate(max_length(120))]
    pub q: Option<String>,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

pub async fn index() -> laravel::Result<Page> {
    let settings = SiteSettings::load().await?;
    apply_public_head(&settings, Some("Album"));

    let albums = load_album_cards(true).await?;

    Ok(inertia::render("Albums/Index", props! { albums }))
}

pub async fn show(album: Album, Query(filters): Query<AlbumShowFilters>) -> laravel::Result<Page> {
    let settings = SiteSettings::load().await?;
    apply_public_head(&settings, Some(&album.title));

    let photo_count = MediaItem::query()
        .filter(
            MediaItem::album_id.eq(album.id)
                & MediaItem::processing_status.eq(ProcessingStatus::Ready)
                & MediaItem::media_type.eq(MediaType::Photo),
        )
        .count()
        .await?;

    let video_count = MediaItem::query()
        .filter(
            MediaItem::album_id.eq(album.id)
                & MediaItem::processing_status.eq(ProcessingStatus::Ready)
                & MediaItem::media_type.eq(MediaType::Video),
        )
        .count()
        .await?;

    let mut query = MediaItem::query()
        .filter(MediaItem::album_id.eq(album.id) & MediaItem::processing_status.eq(ProcessingStatus::Ready));

    match filters.media_type {
        MediaTypeFilter::Photo => {
            query = query.filter(MediaItem::media_type.eq(MediaType::Photo));
        }
        MediaTypeFilter::Video => {
            query = query.filter(MediaItem::media_type.eq(MediaType::Video));
        }
        MediaTypeFilter::All => {}
    }

    if let Some(ref search) = filters.q {
        query = query.filter(MediaItem::caption.contains(search) | MediaItem::original_filename.contains(search));
    }

    query = match filters.sort {
        SortOrder::Newest => query
            .order_by(MediaItem::taken_at.desc())
            .order_by(MediaItem::created_at.desc())
            .order_by(MediaItem::id.desc()),
        SortOrder::Oldest => query
            .order_by(MediaItem::taken_at.asc())
            .order_by(MediaItem::created_at.asc())
            .order_by(MediaItem::id.asc()),
    };

    let album_lookup = HashMap::from([(album.id, (album.title.clone(), album.slug.clone()))]);
    let media = query
        .paginate(48)
        .await?
        .appends(&filters)
        .map(|item| to_public_media(item, &album_lookup));

    Ok(inertia::render(
        "Albums/Show",
        props! {
            album,
            media,
            filters,
            photo_count,
            video_count,
        },
    ))
}
