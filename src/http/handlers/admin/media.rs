use std::collections::HashMap;

use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::{Sometimes, ValidRequest};
use serde::Serialize;

use crate::actions;
use crate::http::handlers::admin::dashboard::to_admin_summary;
use crate::models::{Album, MediaItem, MediaItemPolicy, MediaType, ProcessingStatus, User};

#[laravel::query]
#[derive(Serialize)]
pub struct AdminMediaFilters {
    pub album_id: Option<u64>,
    pub status: Option<ProcessingStatus>,
    pub media_type: Option<MediaType>,
    #[validate(max_length(120))]
    pub q: Option<String>,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UploadMedia {
    #[validate(required, exists(Album::id))]
    pub album_id: u64,
    #[validate(max_length(500))]
    pub caption: Option<String>,
    #[validate(required, min_items(1), max_items(50), each(mimes("image/*", "video/*")))]
    pub files: Vec<UploadedFile>,
}

#[laravel::input]
#[validate(authorize(MediaItemPolicy::update, route))]
pub struct UpdateMedia {
    #[validate(exists(Album::id))]
    pub album_id: Sometimes<u64>,
    #[validate(max_length(1000))]
    pub caption: Sometimes<Option<String>>,
    pub taken_at: Sometimes<Option<Timestamp>>,
}

pub async fn index(Query(filters): Query<AdminMediaFilters>) -> laravel::Result<Page> {
    let albums = Album::query()
        .order_by(Album::event_date.desc())
        .order_by(Album::title.asc())
        .get()
        .await?;

    let album_titles: HashMap<u64, String> = albums.iter().map(|a| (a.id, a.title.clone())).collect();

    let mut query = MediaItem::query();

    if let Some(album_id) = filters.album_id {
        query = query.filter(MediaItem::album_id.eq(album_id));
    }

    if let Some(status) = filters.status {
        query = query.filter(MediaItem::processing_status.eq(status));
    }

    if let Some(media_type) = filters.media_type {
        query = query.filter(MediaItem::media_type.eq(media_type));
    }

    if let Some(ref search) = filters.q {
        query = query.filter(MediaItem::caption.contains(search) | MediaItem::original_filename.contains(search));
    }

    let media = query
        .order_by(MediaItem::id.desc())
        .paginate(30)
        .await?
        .appends(&filters)
        .map(|item| to_admin_summary(item, &album_titles));

    Ok(inertia::render(
        "Admin/Media/Index",
        props! {
            media,
            albums,
            filters,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    input: ValidRequest<UploadMedia>,
) -> laravel::Result<Response> {
    user.authorize(MediaItemPolicy::manage, ()).await?;

    let (form, request) = input.into_parts();
    let album = Album::find_or_fail(form.album_id).await?;

    let mut created = Vec::with_capacity(form.files.len());
    for file in form.files {
        let item = actions::media::ingest_uploaded_file(&album, file, form.caption.clone()).await?;
        created.push(item);
    }

    if request.wants_json() {
        return Ok(Json(serde_json::json!({
            "uploaded": created.len(),
            "items": created,
        }))
        .into_response());
    }

    inertia::flash(
        "toast",
        format!("{} file berhasil diunggah dan masuk antrean.", created.len()),
    )?;

    Ok(Redirect::back().into_response())
}

pub async fn update(mut media_item: MediaItem, Valid(form): Valid<UpdateMedia>) -> laravel::Result<Redirect> {
    if let Some(album_id) = form.album_id.present() {
        update!(media_item { album_id }).await?;
    }
    if let Some(caption) = form.caption.present() {
        update!(media_item { caption }).await?;
    }
    if let Some(taken_at) = form.taken_at.present() {
        update!(media_item { taken_at }).await?;
    }

    inertia::flash("toast", "Detail media berhasil diperbarui.")?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(user): Authenticated<User>, media_item: MediaItem) -> laravel::Result<Redirect> {
    user.authorize(MediaItemPolicy::delete, &media_item).await?;

    actions::media::delete(media_item).await?;

    inertia::flash("toast", "Media berhasil dihapus secara permanen.")?;

    Ok(Redirect::back())
}
