use std::io::Cursor;

use app::jobs::ProcessMediaItem;
use app::models::{Album, MediaItem, ProcessingStatus};
use image::{DynamicImage, ImageFormat};
use laravel::process::{self, Invocation};
use laravel::storage;
use laravel::testing::prelude::*;

#[laravel::test]
async fn process_media_job_converts_photo_to_webp_variants(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let album = Album::factory().create().await?;

    let mut png_bytes = Vec::new();
    DynamicImage::new_rgb8(800, 600)
        .write_to(&mut Cursor::new(&mut png_bytes), ImageFormat::Png)
        .unwrap();

    let orig_path = "originals/sample.png";
    disk.put(orig_path, png_bytes).await?;

    let item = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .pending()
        .state(|m, _| m.original_path(orig_path.to_owned()))
        .create()
        .await?;

    app.job(ProcessMediaItem { media_item_id: item.id })
        .await
        .assert_succeeded();

    let updated = MediaItem::find_or_fail(item.id).await?;
    assert_eq!(updated.processing_status, ProcessingStatus::Ready);
    assert_eq!(updated.width, Some(800));
    assert_eq!(updated.height, Some(600));
    assert_eq!(
        updated.display_path.as_deref(),
        Some(format!("display/{}.webp", item.id).as_str())
    );
    assert_eq!(
        updated.thumbnail_path.as_deref(),
        Some(format!("thumbnails/{}.webp", item.id).as_str())
    );

    disk.assert_exists(updated.display_path.as_deref().unwrap()).await;
    disk.assert_exists(updated.thumbnail_path.as_deref().unwrap()).await;

    Ok(())
}

#[laravel::test]
async fn process_media_job_transcodes_video_using_ffmpeg(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let processes = process::fake()
        .with(
            "ffprobe *",
            r#"{"streams":[{"codec_type":"video","width":1920,"height":1080}],"format":{"duration":"12.4","tags":{"creation_time":"2026-08-17T10:00:00Z"}}}"#,
        )
        .with("ffmpeg *", |inv: &Invocation| {
            if let Some(out_path) = inv.arguments().last() {
                let _ = std::fs::write(out_path, b"fake-media-bytes");
            }
            process::result()
        });

    let album = Album::factory().create().await?;
    let orig_path = "originals/clip.mp4";
    disk.put(orig_path, b"fake-mp4-input").await?;

    let item = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .video()
        .pending()
        .state(|m, _| {
            m.original_path(orig_path.to_owned())
                .taken_at(None::<laravel::time::Timestamp>)
        })
        .create()
        .await?;

    app.job(ProcessMediaItem { media_item_id: item.id })
        .await
        .assert_succeeded();

    let updated = MediaItem::find_or_fail(item.id).await?;
    assert_eq!(updated.processing_status, ProcessingStatus::Ready);
    assert_eq!(updated.duration_sec, Some(12));
    assert_eq!(updated.width, Some(1920));
    assert_eq!(updated.height, Some(1080));
    assert!(updated.taken_at.is_some());
    assert_eq!(
        updated.display_path.as_deref(),
        Some(format!("display/{}.mp4", item.id).as_str())
    );
    assert_eq!(
        updated.thumbnail_path.as_deref(),
        Some(format!("thumbnails/{}.webp", item.id).as_str())
    );

    disk.assert_exists(updated.display_path.as_deref().unwrap()).await;
    disk.assert_exists(updated.thumbnail_path.as_deref().unwrap()).await;
    processes.assert_ran_where(|inv| inv.program() == "ffprobe");
    processes.assert_ran_where(|inv| inv.program() == "ffmpeg");

    Ok(())
}

#[laravel::test]
async fn process_media_job_marks_failed_on_error(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let album = Album::factory().create().await?;

    let item = MediaItem::factory()
        .for_(MediaItem::album, &album)
        .pending()
        .state(|m, _| m.original_path("originals/missing-file.jpg".to_owned()))
        .create()
        .await?;

    app.job(ProcessMediaItem { media_item_id: item.id })
        .await
        .assert_failed();

    let updated = MediaItem::find_or_fail(item.id).await?;
    assert_eq!(updated.processing_status, ProcessingStatus::Failed);
    assert!(updated.processing_error.is_some());

    Ok(())
}
