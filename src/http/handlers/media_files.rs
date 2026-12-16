use std::path::Path;

use laravel::auth::Auth;
use laravel::prelude::*;
use laravel::storage;

use crate::models::{MediaItem, ProcessingStatus, SiteSettings, User};

#[laravel::query]
pub struct DownloadQuery {
    pub variant: Option<String>,
}

pub async fn thumb(media_item: MediaItem, auth: Auth<User>) -> laravel::Result<Response> {
    ensure_accessible(&media_item, &auth).await?;

    let path = media_item
        .thumbnail_path
        .as_deref()
        .or(media_item.display_path.as_deref())
        .or_abort(404)?;

    Ok(storage::response(path)?
        .with_header("cache-control", "public, max-age=31536000, immutable")
        .into_response())
}

pub async fn stream(media_item: MediaItem, auth: Auth<User>) -> laravel::Result<Response> {
    ensure_accessible(&media_item, &auth).await?;

    let path = media_item.display_path.as_deref().unwrap_or(&media_item.original_path);

    Ok(storage::response(path)?
        .with_header("cache-control", "public, max-age=86400")
        .into_response())
}

pub async fn download(
    media_item: MediaItem,
    auth: Auth<User>,
    Query(query): Query<DownloadQuery>,
) -> laravel::Result<Response> {
    ensure_accessible(&media_item, &auth).await?;

    let settings = SiteSettings::load().await?;
    let is_admin = auth.user().await?.is_some_and(|u| u.is_admin);
    laravel::abort_unless(settings.allow_download || is_admin, 403)?;

    let use_display = query.variant.as_deref() == Some("display");
    let (path, download_name) = if use_display && let Some(ref display_path) = media_item.display_path {
        let stem = Path::new(&media_item.original_filename)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("media");
        let ext = Path::new(display_path)
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("bin");
        (display_path.as_str(), format!("{stem}.{ext}"))
    } else {
        (media_item.original_path.as_str(), media_item.original_filename.clone())
    };

    Ok(storage::download(path)?.name(download_name).into_response())
}

async fn ensure_accessible(media_item: &MediaItem, auth: &Auth<User>) -> laravel::Result<()> {
    if media_item.processing_status == ProcessingStatus::Ready {
        return Ok(());
    }

    let is_admin = auth.user().await?.is_some_and(|u| u.is_admin);
    laravel::abort_unless(is_admin, 404)?;

    Ok(())
}
