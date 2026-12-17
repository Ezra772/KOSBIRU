use app::models::{Album, MediaItem, SiteSettings, User};
use laravel::storage;
use laravel::testing::prelude::*;

#[laravel::test]
async fn media_stream_supports_range_requests_and_blocks_pending(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let album = Album::factory().create().await?;

    let pending = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .pending()
        .create()
        .await?;
    app.get(format!("/kosbiru/media/{}/stream", pending.id))
        .await
        .assert_not_found();

    let ready = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .video()
        .create()
        .await?;
    let display = ready.display_path.as_deref().unwrap();
    disk.put(display, b"0123456789abcdef").await?;

    let range_resp = app
        .get(format!("/kosbiru/media/{}/stream", ready.id))
        .header("range", "bytes=0-4")
        .await;

    range_resp
        .assert_status(206)
        .assert_header("content-range", "bytes 0-4/16")
        .assert_header("accept-ranges", "bytes");
    assert_eq!(range_resp.text(), "01234");

    Ok(())
}

#[laravel::test]
async fn media_download_respects_allow_download_setting(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let admin = User::factory().admin().create().await?;
    let album = Album::factory().create().await?;
    let item = MediaItem::factory().for_(MediaItem::album, &album).create().await?;

    disk.put(&item.original_path, b"original-bytes").await?;
    disk.put(item.display_path.as_deref().unwrap(), b"compact-bytes")
        .await?;

    let mut settings = SiteSettings {
        allow_download: true,
        ..Default::default()
    };
    settings.save().await?;

    let orig = app.get(format!("/kosbiru/media/{}/download", item.id)).await;
    orig.assert_ok();
    assert_eq!(orig.text(), "original-bytes");

    let compact = app
        .get(format!("/kosbiru/media/{}/download?variant=display", item.id))
        .await;
    compact.assert_ok();
    assert_eq!(compact.text(), "compact-bytes");

    settings.allow_download = false;
    settings.save().await?;

    app.get(format!("/kosbiru/media/{}/download", item.id))
        .await
        .assert_forbidden();

    app.get(format!("/kosbiru/media/{}/download", item.id))
        .acting_as(&admin)
        .await
        .assert_ok();

    Ok(())
}
