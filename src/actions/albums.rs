use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::civil::Date;

use crate::actions::media;
use crate::models::Album;

pub async fn create(title: String, description: Option<String>, event_date: Option<Date>) -> laravel::Result<Album> {
    let slug = unique_slug(&title, None).await?;

    create!(Album {
        title,
        slug,
        description,
        event_date,
    })
    .await
}

pub async fn update_album(
    mut album: Album,
    title: String,
    description: Option<String>,
    event_date: Option<Date>,
    cover_media_id: Option<u64>,
) -> laravel::Result<Album> {
    let slug = if album.title != title {
        unique_slug(&title, Some(album.id)).await?
    } else {
        album.slug.clone()
    };

    update!(album {
        title,
        slug,
        description,
        event_date,
        cover_media_id,
    })
    .await?;

    Ok(album)
}

pub async fn delete(album: Album) -> laravel::Result<()> {
    let items = album.media_items().get().await?;

    for item in items {
        media::delete_files(&item).await?;
    }

    album.delete().await?;

    Ok(())
}

async fn unique_slug(title: &str, ignore_id: Option<u64>) -> laravel::Result<String> {
    let base = {
        let s = title.ascii().slug();
        if s.is_empty() { "album".to_owned() } else { s }
    };

    let mut candidate = base.clone();
    let mut suffix = 2u32;

    loop {
        let mut query = Album::query().filter(Album::slug.eq(&candidate));
        if let Some(id) = ignore_id {
            query = query.filter(Album::id.ne(id));
        }

        if !query.exists().await? {
            return Ok(candidate);
        }

        candidate = format!("{base}-{suffix}");
        suffix += 1;
    }
}
