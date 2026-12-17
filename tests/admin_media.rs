use std::io::Cursor;

use app::jobs::ProcessMediaItem;
use app::models::{Album, MediaItem, ProcessingStatus, SiteSettings, User};
use image::{DynamicImage, ImageFormat};
use laravel::http::client::Attachment;
use laravel::testing::prelude::*;
use laravel::{queue, storage};

#[laravel::test]
async fn admin_can_bulk_upload_photos_and_queue_processing(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let queue = queue::fake();
    let admin = User::factory().admin().create().await?;
    let album = Album::factory().create().await?;

    let response = app
        .post("/kosbiru/admin/media")
        .acting_as(&admin)
        .attach("files[]", Attachment::fake_image("foto1.png", 120, 80))
        .attach("files[]", Attachment::fake_image("foto2.png", 80, 120))
        .form([
            ("album_id", album.id.to_string()),
            ("caption", "Makan malam".to_owned()),
        ])
        .await;

    response.assert_redirect();

    let items = MediaItem::query()
        .filter(MediaItem::album_id.eq(album.id))
        .get()
        .await?;
    assert_eq!(items.len(), 2);
    assert!(items.iter().all(|i| i.processing_status == ProcessingStatus::Pending));

    for item in &items {
        let id = item.id;
        queue.assert_pushed_where::<ProcessMediaItem>(move |job| job.media_item_id == id);
    }

    Ok(())
}

#[laravel::test]
async fn admin_can_create_album_via_json_and_upload_jpeg_photo(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let queue = queue::fake();
    let admin = User::factory().admin().create().await?;

    let album_resp = app
        .post("/kosbiru/admin/albums")
        .acting_as(&admin)
        .header("Accept", "application/json")
        .json(json!({ "title": "Bakar-Bakar Kos" }))
        .await;
    album_resp.assert_created();
    let album_json: serde_json::Value = serde_json::from_str(&album_resp.text())?;
    let album_id = album_json["album"]["id"].as_u64().unwrap();

    let mut jpeg_bytes = Vec::new();
    DynamicImage::new_rgb8(160, 120)
        .write_to(&mut Cursor::new(&mut jpeg_bytes), ImageFormat::Jpeg)
        .unwrap();

    let upload_resp = app
        .post("/kosbiru/admin/media")
        .acting_as(&admin)
        .header("Accept", "application/json")
        .attach("files[]", Attachment::from_data(jpeg_bytes, "aasdad.jpeg"))
        .form([
            ("album_id", album_id.to_string()),
            ("caption", "Bakar-Bakar Sebelum Pulang".to_owned()),
        ])
        .await;

    upload_resp.assert_ok();
    let upload_json: serde_json::Value = serde_json::from_str(&upload_resp.text())?;
    assert_eq!(upload_json["uploaded"].as_u64(), Some(1));
    let item_id = upload_json["items"][0]["id"].as_u64().unwrap();
    queue.assert_pushed_where::<ProcessMediaItem>(move |job| job.media_item_id == item_id);

    Ok(())
}

#[laravel::test]
async fn admin_can_upload_via_chunks_update_reprocess_and_delete(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let queue = queue::fake();
    let admin = User::factory().admin().create().await?;
    let album_a = Album::factory().create().await?;
    let album_b = Album::factory().create().await?;

    app.post("/kosbiru/admin/uploads/init")
        .acting_as(&admin)
        .header("Accept", "application/json")
        .json(json!({
            "album_id": album_a.id,
            "filename": "payload.exe",
            "total_size": 100,
            "mime_type": "application/octet-stream",
        }))
        .await
        .assert_status(422)
        .assert_invalid(&["filename"]);

    let init = app
        .post("/kosbiru/admin/uploads/init")
        .acting_as(&admin)
        .json(json!({
            "album_id": album_a.id,
            "filename": "video-liburan.mp4",
            "total_size": 10,
            "mime_type": "video/mp4",
        }))
        .await;
    init.assert_ok();
    let init_json: serde_json::Value = serde_json::from_str(&init.text())?;
    let upload_id = init_json["upload_id"].as_str().unwrap().to_owned();

    app.post(format!("/kosbiru/admin/uploads/{upload_id}/chunk"))
        .acting_as(&admin)
        .attach("chunk", Attachment::from_data(b"hello".as_slice(), "part0"))
        .form([("index", "0")])
        .await
        .assert_ok();

    app.post(format!("/kosbiru/admin/uploads/{upload_id}/chunk"))
        .acting_as(&admin)
        .attach("chunk", Attachment::from_data(b"world".as_slice(), "part1"))
        .form([("index", "1")])
        .await
        .assert_ok();

    let complete = app
        .post(format!("/kosbiru/admin/uploads/{upload_id}/complete"))
        .acting_as(&admin)
        .json(json!({
            "caption": "Video chunked",
            "total_chunks": 2,
        }))
        .await;
    complete.assert_ok();

    let complete_json: serde_json::Value = serde_json::from_str(&complete.text())?;
    let item_id = complete_json["media_item"]["id"].as_u64().unwrap();
    let item = MediaItem::find_or_fail(item_id).await?;
    assert_eq!(item.file_size, 10);
    disk.assert_contents(&item.original_path, b"helloworld").await;
    queue.assert_pushed_where::<ProcessMediaItem>(move |job| job.media_item_id == item_id);

    app.patch(format!("/kosbiru/admin/media/{item_id}"))
        .acting_as(&admin)
        .form([
            ("album_id", album_b.id.to_string()),
            ("caption", "Caption baru".to_owned()),
            ("taken_at", "2026-12-17T14:30:00Z".to_owned()),
        ])
        .await
        .assert_redirect();

    let moved = MediaItem::find_or_fail(item_id).await?;
    assert_eq!(moved.album_id, album_b.id);
    assert_eq!(moved.caption.as_deref(), Some("Caption baru"));
    assert!(moved.taken_at.is_some());

    app.post(format!("/kosbiru/admin/media/{item_id}/reprocess"))
        .acting_as(&admin)
        .await
        .assert_redirect();

    app.delete(format!("/kosbiru/admin/media/{item_id}"))
        .acting_as(&admin)
        .await
        .assert_redirect();

    app.assert_model_missing(&moved).await;
    disk.assert_missing(&moved.original_path).await;

    Ok(())
}

#[laravel::test]
async fn admin_can_update_site_settings(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.put("/kosbiru/admin/settings")
        .acting_as(&admin)
        .form([
            ("welcome_title", "Kos Biru 2026"),
            ("welcome_text", "Dokumentasi lengkap."),
            ("allow_indexing", "on"),
        ])
        .await
        .assert_redirect();

    let settings = SiteSettings::load().await?;
    assert_eq!(settings.welcome_title, "Kos Biru 2026");
    assert_eq!(settings.welcome_text, "Dokumentasi lengkap.");
    assert!(!settings.allow_download);
    assert!(settings.allow_indexing);

    Ok(())
}
