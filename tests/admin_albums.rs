use app::models::{Album, MediaItem, User};
use laravel::storage;
use laravel::testing::prelude::*;

#[laravel::test]
async fn admin_can_create_update_and_delete_albums(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let admin = User::factory().admin().create().await?;

    app.post("/kosbiru/admin/albums")
        .acting_as(&admin)
        .form([("title", "")])
        .await
        .assert_invalid(&["title"]);

    let create_resp = app
        .post("/kosbiru/admin/albums")
        .acting_as(&admin)
        .form([
            ("title", "Liburan 2026"),
            ("description", "Jalan-jalan bareng satu kos"),
            ("event_date", "2026-08-17"),
        ])
        .await;

    let album = Album::first_where(Album::title.eq("Liburan 2026"))
        .await?
        .expect("album should exist");
    create_resp.assert_redirect_to(format!("/kosbiru/admin/albums/{}/edit", album.id));

    let media = MediaItem::factory().for_(MediaItem::album, &album).create().await?;
    let other_album = Album::factory().create().await?;
    let foreign_media = MediaItem::factory()
        .for_(MediaItem::album, &other_album)
        .create()
        .await?;

    disk.put(&media.original_path, b"orig").await?;
    if let Some(ref display) = media.display_path {
        disk.put(display, b"disp").await?;
    }
    if let Some(ref thumb) = media.thumbnail_path {
        disk.put(thumb, b"thumb").await?;
    }

    app.put(format!("/kosbiru/admin/albums/{}", album.id))
        .acting_as(&admin)
        .form([
            ("title", "Liburan Kos Biru 2026".to_owned()),
            ("description", "Updated".to_owned()),
            ("cover_media_id", foreign_media.id.to_string()),
        ])
        .await
        .assert_invalid(&["cover_media_id"]);

    app.put(format!("/kosbiru/admin/albums/{}", album.id))
        .acting_as(&admin)
        .form([
            ("title", "Liburan Kos Biru 2026".to_owned()),
            ("description", "Updated".to_owned()),
            ("cover_media_id", media.id.to_string()),
        ])
        .await
        .assert_redirect();

    let updated = Album::find_or_fail(album.id).await?;
    assert_eq!(updated.title, "Liburan Kos Biru 2026");
    assert_eq!(updated.cover_media_id, Some(media.id));

    app.delete(format!("/kosbiru/admin/albums/{}", album.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/kosbiru/admin/albums");

    app.assert_model_missing(&updated).await;
    app.assert_model_missing(&media).await;
    disk.assert_missing(&media.original_path).await;
    disk.assert_missing(media.display_path.as_deref().unwrap()).await;
    disk.assert_missing(media.thumbnail_path.as_deref().unwrap()).await;

    Ok(())
}
