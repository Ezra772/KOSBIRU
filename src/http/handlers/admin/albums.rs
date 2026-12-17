use std::collections::HashMap;

use laravel::http::StatusCode;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::{ValidRequest, invalid};

use crate::actions;
use crate::http::handlers::admin::dashboard::to_admin_summary;
use crate::http::handlers::gallery::load_album_cards;
use crate::models::{Album, AlbumPolicy, MediaItem, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreAlbum {
    #[validate(required, max_length(150))]
    pub title: String,
    #[validate(max_length(2000))]
    pub description: Option<String>,
    pub event_date: Option<Date>,
}

#[laravel::input]
#[validate(authorize(AlbumPolicy::update, route))]
pub struct UpdateAlbum {
    #[validate(required, max_length(150))]
    pub title: String,
    #[validate(max_length(2000))]
    pub description: Option<String>,
    pub event_date: Option<Date>,
    #[validate(exists(MediaItem::id))]
    pub cover_media_id: Option<u64>,
}

pub async fn index() -> laravel::Result<Page> {
    let albums = load_album_cards(true).await?;

    Ok(inertia::render("Admin/Albums/Index", props! { albums }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    input: ValidRequest<StoreAlbum>,
) -> laravel::Result<Response> {
    user.authorize(AlbumPolicy::manage, ()).await?;

    let (form, request) = input.into_parts();
    let album = actions::albums::create(form.title, form.description, form.event_date).await?;

    if request.wants_json() {
        return Ok((StatusCode::CREATED, Json(serde_json::json!({ "album": album }))).into_response());
    }

    inertia::flash("toast", format!("Album \"{}\" berhasil dibuat.", album.title))?;

    Ok(redirect!(edit, &album).into_response())
}

pub async fn edit(album: Album) -> laravel::Result<Page> {
    let all_albums = Album::query().order_by(Album::title.asc()).get().await?;
    let album_titles = HashMap::from([(album.id, album.title.clone())]);

    let items: Vec<_> = MediaItem::query()
        .filter(MediaItem::album_id.eq(album.id))
        .order_by(MediaItem::taken_at.desc())
        .order_by(MediaItem::id.desc())
        .get()
        .await?
        .into_iter()
        .map(|item| to_admin_summary(item, &album_titles))
        .collect();

    Ok(inertia::render(
        "Admin/Albums/Edit",
        props! {
            album,
            items,
            all_albums,
        },
    ))
}

pub async fn update(album: Album, Valid(form): Valid<UpdateAlbum>) -> laravel::Result<Redirect> {
    if let Some(cover_id) = form.cover_media_id {
        let belongs_to_album = MediaItem::query()
            .filter(MediaItem::id.eq(cover_id) & MediaItem::album_id.eq(album.id))
            .exists()
            .await?;

        if !belongs_to_album {
            invalid!(cover_media_id => "Media sampul harus berasal dari album ini.");
        }
    }

    let updated = actions::albums::update_album(
        album,
        form.title,
        form.description,
        form.event_date,
        form.cover_media_id,
    )
    .await?;

    inertia::flash("toast", format!("Album \"{}\" berhasil diperbarui.", updated.title))?;

    Ok(redirect!(edit, &updated))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, album: Album) -> laravel::Result<Redirect> {
    user.authorize(AlbumPolicy::delete, &album).await?;

    let title = album.title.clone();
    actions::albums::delete(album).await?;

    inertia::flash("toast", format!("Album \"{title}\" dihapus."))?;

    Ok(redirect!(index))
}
