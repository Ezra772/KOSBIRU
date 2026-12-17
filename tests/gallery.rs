use app::models::{Album, MediaItem, SiteSettings};
use laravel::testing::prelude::*;

#[laravel::test]
async fn public_gallery_renders_ready_media_and_albums(app: Application) -> laravel::Result<()> {
    let album = Album::factory().create().await?;
    let ready = MediaItem::factory().for_(MediaItem::album, &album).create().await?;
    let pending = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .pending()
        .create()
        .await?;

    let response = app.get("/kosbiru/").await;

    response
        .assert_ok()
        .assert_inertia()
        .component("Gallery/Index")
        .has("albums")
        .has("media.data")
        .equals("total_media_count", 1)
        .has("since_year")
        .satisfies("media.data", |items: Vec<serde_json::Value>| {
            let ids: Vec<u64> = items
                .iter()
                .filter_map(|v| v.get("id").and_then(|id| id.as_u64()))
                .collect();
            ids.contains(&ready.id) && !ids.contains(&pending.id)
        });

    Ok(())
}

#[laravel::test]
async fn public_gallery_filters_by_type_and_search(app: Application) -> laravel::Result<()> {
    let album = Album::factory().create().await?;
    let photo = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .state(|item, _| item.caption(Some("Bakar sate di kos".to_owned())))
        .create()
        .await?;
    let video = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .video()
        .state(|item, _| item.caption(Some("Karaoke malam".to_owned())))
        .create()
        .await?;

    app.get("/kosbiru/?media_type=video")
        .await
        .assert_ok()
        .assert_inertia()
        .satisfies("media.data", |items: Vec<serde_json::Value>| {
            let ids: Vec<u64> = items
                .iter()
                .filter_map(|v| v.get("id").and_then(|id| id.as_u64()))
                .collect();
            ids.contains(&video.id) && !ids.contains(&photo.id)
        });

    app.get("/kosbiru/?q=sate")
        .await
        .assert_ok()
        .assert_inertia()
        .satisfies("media.data", |items: Vec<serde_json::Value>| {
            let ids: Vec<u64> = items
                .iter()
                .filter_map(|v| v.get("id").and_then(|id| id.as_u64()))
                .collect();
            ids.contains(&photo.id) && !ids.contains(&video.id)
        });

    Ok(())
}

#[laravel::test]
async fn public_albums_and_album_show_pages_render(app: Application) -> laravel::Result<()> {
    let album = Album::factory().create().await?;
    let item = MediaItem::factory().for_(MediaItem::album, &album).create().await?;

    app.get("/kosbiru/albums")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Albums/Index")
        .has("albums");

    app.get(format!("/kosbiru/albums/{}", album.slug))
        .await
        .assert_ok()
        .assert_inertia()
        .component("Albums/Show")
        .equals("album.id", album.id)
        .equals("photo_count", 1)
        .equals("video_count", 0)
        .satisfies("media.data", |items: Vec<serde_json::Value>| {
            items.len() == 1 && items[0].get("id").and_then(|v| v.as_u64()) == Some(item.id)
        });

    Ok(())
}

#[laravel::test]
async fn public_gallery_honors_noindex_setting(app: Application) -> laravel::Result<()> {
    let settings = SiteSettings {
        allow_indexing: false,
        ..Default::default()
    };
    settings.save().await?;

    app.get("/kosbiru/")
        .await
        .assert_ok()
        .assert_see(r#"name="robots" content="noindex, nofollow""#);

    Ok(())
}
