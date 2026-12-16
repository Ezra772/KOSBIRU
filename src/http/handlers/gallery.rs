use std::collections::HashMap;

use laravel::db::{self, col};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::models::{Album, MediaItem, MediaType, ProcessingStatus, SiteSettings};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum MediaTypeFilter {
    All,
    Photo,
    Video,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum SortOrder {
    Newest,
    Oldest,
}

#[laravel::query]
#[derive(Serialize)]
pub struct GalleryFilters {
    pub album: Option<String>,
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

#[derive(Serialize)]
pub struct AlbumCard {
    pub id: u64,
    pub title: String,
    pub slug: String,
    pub description: Option<String>,
    pub event_date: Option<laravel::time::civil::Date>,
    pub photo_count: i64,
    pub video_count: i64,
    pub media_count: i64,
    pub cover_url: Option<String>,
}

#[derive(Serialize)]
pub struct PublicMediaItem {
    pub id: u64,
    pub album_id: u64,
    pub album_title: String,
    pub album_slug: String,
    pub media_type: MediaType,
    pub original_filename: String,
    pub caption: Option<String>,
    pub taken_at: Option<laravel::time::Timestamp>,
    pub created_at: laravel::time::Timestamp,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub duration_sec: Option<i32>,
    pub file_size: i64,
    pub thumb_url: String,
    pub stream_url: String,
    pub download_original_url: String,
    pub download_compact_url: String,
}

pub async fn index(Query(filters): Query<GalleryFilters>) -> laravel::Result<Page> {
    let settings = SiteSettings::load().await?;
    apply_public_head(&settings, None);

    let albums = load_album_cards(false).await?;
    let album_lookup: HashMap<u64, (String, String)> = albums
        .iter()
        .map(|a| (a.id, (a.title.clone(), a.slug.clone())))
        .collect();

    let selected_album = if let Some(ref slug) = filters.album {
        Album::first_where(Album::slug.eq(slug)).await?
    } else {
        None
    };

    let mut query = MediaItem::query().filter(MediaItem::processing_status.eq(ProcessingStatus::Ready));

    if let Some(ref album) = selected_album {
        query = query.filter(MediaItem::album_id.eq(album.id));
    }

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

    let media = query
        .paginate(36)
        .await?
        .appends(&filters)
        .map(|item| to_public_media(item, &album_lookup));

    let total_media_count = MediaItem::query()
        .filter(MediaItem::processing_status.eq(ProcessingStatus::Ready))
        .count()
        .await?;

    let earliest_item = MediaItem::query()
        .filter(MediaItem::processing_status.eq(ProcessingStatus::Ready))
        .order_by(MediaItem::taken_at.asc())
        .order_by(MediaItem::created_at.asc())
        .first()
        .await?;

    let since_year = earliest_item
        .and_then(|item| {
            let ts = item.taken_at.unwrap_or(item.created_at);
            ts.in_tz("UTC").ok().map(|z| z.year())
        })
        .unwrap_or(2026);

    let highlights: Vec<PublicMediaItem> = {
        let mut photos = MediaItem::query()
            .filter(
                MediaItem::processing_status.eq(ProcessingStatus::Ready) & MediaItem::media_type.eq(MediaType::Photo),
            )
            .order_by(MediaItem::taken_at.desc())
            .order_by(MediaItem::created_at.desc())
            .order_by(MediaItem::id.desc())
            .limit(6)
            .get()
            .await?;

        if photos.len() < 6 {
            let existing_ids: Vec<u64> = photos.iter().map(|p| p.id).collect();
            let mut extra = MediaItem::query()
                .filter(MediaItem::processing_status.eq(ProcessingStatus::Ready))
                .order_by(MediaItem::taken_at.desc())
                .order_by(MediaItem::created_at.desc())
                .order_by(MediaItem::id.desc())
                .limit(6)
                .get()
                .await?;
            extra.retain(|m| !existing_ids.contains(&m.id));
            photos.extend(extra.into_iter().take(6 - photos.len()));
        }

        photos
            .into_iter()
            .map(|item| to_public_media(item, &album_lookup))
            .collect()
    };

    Ok(inertia::render(
        "Gallery/Index",
        props! {
            albums,
            media,
            highlights,
            filters,
            selected_album,
            total_media_count,
            since_year,
        },
    ))
}

pub fn apply_public_head(settings: &SiteSettings, title: Option<&str>) {
    let mut head = Head::new().description(&settings.welcome_text);
    if let Some(title) = title {
        head = head.title(title);
    }
    if !settings.allow_indexing {
        head = head.hidden_from_robots();
    }
    head::merge(head);
}

#[derive(db::FromRow)]
struct AlbumMediaStat {
    album_id: u64,
    media_type: String,
    cnt: i64,
    latest_id: i64,
}

pub async fn load_album_cards(include_empty: bool) -> laravel::Result<Vec<AlbumCard>> {
    let albums = Album::query()
        .order_by(Album::event_date.desc())
        .order_by(Album::created_at.desc())
        .order_by(Album::id.desc())
        .get()
        .await?;

    if albums.is_empty() {
        return Ok(Vec::new());
    }

    let stats: Vec<AlbumMediaStat> = db::table("media_items")
        .select((
            "album_id",
            "type as media_type",
            col("id").count().alias("cnt"),
            col("id").max().alias("latest_id"),
        ))
        .filter(col("processing_status").eq("ready"))
        .group_by(["album_id", "type"])
        .get()
        .await?;

    let mut counts_map: HashMap<u64, (i64, i64, Option<u64>)> = HashMap::new();
    for stat in stats {
        let entry = counts_map.entry(stat.album_id).or_insert((0, 0, None));
        if stat.media_type == "photo" {
            entry.0 += stat.cnt;
        } else if stat.media_type == "video" {
            entry.1 += stat.cnt;
        }
        let latest = u64::try_from(stat.latest_id).ok();
        if let Some(id) = latest
            && entry.2.is_none_or(|cur| id > cur)
        {
            entry.2 = Some(id);
        }
    }

    let mut cards = Vec::with_capacity(albums.len());
    for album in albums {
        let (photo_count, video_count, fallback_id) = counts_map.get(&album.id).copied().unwrap_or((0, 0, None));
        let media_count = photo_count + video_count;

        if !include_empty && media_count == 0 {
            continue;
        }

        let cover_id = album.cover_media_id.or(fallback_id);
        let cover_url = cover_id.map(|id| format!("/kosbiru/media/{id}/thumb"));

        cards.push(AlbumCard {
            id: album.id,
            title: album.title,
            slug: album.slug,
            description: album.description,
            event_date: album.event_date,
            photo_count,
            video_count,
            media_count,
            cover_url,
        });
    }

    Ok(cards)
}

pub fn to_public_media(item: MediaItem, album_lookup: &HashMap<u64, (String, String)>) -> PublicMediaItem {
    let (album_title, album_slug) = album_lookup
        .get(&item.album_id)
        .cloned()
        .unwrap_or_else(|| ("Album".to_owned(), String::new()));

    let id = item.id;
    PublicMediaItem {
        id,
        album_id: item.album_id,
        album_title,
        album_slug,
        media_type: item.media_type,
        original_filename: item.original_filename,
        caption: item.caption,
        taken_at: item.taken_at,
        created_at: item.created_at,
        width: item.width,
        height: item.height,
        duration_sec: item.duration_sec,
        file_size: item.file_size,
        thumb_url: format!("/kosbiru/media/{id}/thumb"),
        stream_url: format!("/kosbiru/media/{id}/stream"),
        download_original_url: format!("/kosbiru/media/{id}/download"),
        download_compact_url: format!("/kosbiru/media/{id}/download?variant=display"),
    }
}
