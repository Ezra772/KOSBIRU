use std::io::{BufReader, Cursor};
use std::path::{Path, PathBuf};

use image::imageops::FilterType;
use image::{DynamicImage, ImageFormat, ImageReader};
use laravel::http::UploadedFile;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::process::Process;
use laravel::storage::{self, Bytes};
use laravel::str;
use laravel::stream::TryStreamExt;
use laravel::time::Timestamp;
use serde::Deserialize;
use tokio::io::{AsyncReadExt, AsyncWriteExt};

use crate::config::media::MediaConfig;
use crate::jobs::ProcessMediaItem;
use crate::models::{Album, MediaItem, MediaType, ProcessingStatus};

pub async fn ingest_uploaded_file(
    album: &Album,
    file: UploadedFile,
    caption: Option<String>,
) -> laravel::Result<MediaItem> {
    let media_type = detect_media_type(&file)?;
    let mime_type = file.content_type().map(str::to_owned);
    let file_size = i64::try_from(file.size()).unwrap_or(i64::MAX);
    let original_filename = sanitize_filename(file.client_name());
    let ext = file.extension().map(str::to_owned).unwrap_or_else(|| match media_type {
        MediaType::Photo => "jpg".to_owned(),
        MediaType::Video => "mp4".to_owned(),
    });

    let stored_name = format!("{}.{}", str::uuid7(), ext);
    let original_path = file.store_as("originals", &stored_name).await?;

    let item = create_and_dispatch(
        album,
        media_type,
        original_filename,
        caption,
        original_path,
        mime_type,
        file_size,
    )
    .await?;

    Ok(item)
}

pub async fn ingest_local_file(
    album: &Album,
    source_path: &Path,
    original_filename: String,
    caption: Option<String>,
    mime_type: Option<String>,
) -> laravel::Result<MediaItem> {
    let metadata = tokio::fs::metadata(source_path).await?;
    let file_size = i64::try_from(metadata.len()).unwrap_or(i64::MAX);
    let ext = Path::new(&original_filename)
        .extension()
        .and_then(|e| e.to_str())
        .map(str::to_lowercase)
        .unwrap_or_else(|| "bin".to_owned());

    let media_type = if is_video_ext(&ext) || mime_type.as_deref().is_some_and(|m| m.starts_with("video/")) {
        MediaType::Video
    } else if is_image_ext(&ext) || mime_type.as_deref().is_some_and(|m| m.starts_with("image/")) {
        MediaType::Photo
    } else {
        return Err(laravel::Error::msg(
            "Unsupported media format; upload an image or video.",
        ));
    };

    let original_path = format!("originals/{}.{}", str::uuid7(), ext);
    stream_file_to_storage(source_path, &original_path).await?;

    create_and_dispatch(
        album,
        media_type,
        sanitize_filename(&original_filename),
        caption,
        original_path,
        mime_type,
        file_size,
    )
    .await
}

async fn create_and_dispatch(
    album: &Album,
    media_type: MediaType,
    original_filename: String,
    caption: Option<String>,
    original_path: String,
    mime_type: Option<String>,
    file_size: i64,
) -> laravel::Result<MediaItem> {
    let item = create!(MediaItem {
        album_id: album.id,
        media_type,
        original_filename,
        caption,
        taken_at: None::<Timestamp>,
        original_path,
        mime_type,
        file_size,
        processing_status: ProcessingStatus::Pending,
    })
    .await?;

    ProcessMediaItem { media_item_id: item.id }.dispatch().await?;

    Ok(item)
}

pub async fn process(item: &mut MediaItem) -> laravel::Result<()> {
    let config = laravel::config().section::<MediaConfig>().clone();

    match item.media_type {
        MediaType::Photo => process_photo(item, &config).await,
        MediaType::Video => process_video(item, &config).await,
    }
}

async fn process_photo(item: &mut MediaItem, config: &MediaConfig) -> laravel::Result<()> {
    let bytes = read_original_bytes(&item.original_path).await?;
    let thumb_width = config.thumb_width;
    let display_width = config.display_width;

    let processed = tokio::task::spawn_blocking(move || -> laravel::Result<ProcessedPhoto> {
        let exif_meta = extract_exif_metadata(&bytes);

        let reader = ImageReader::new(Cursor::new(&bytes))
            .with_guessed_format()
            .map_err(|err| laravel::Error::msg(err.to_string()))?;
        let decoded = reader.decode().map_err(|err| laravel::Error::msg(err.to_string()))?;
        let oriented = apply_exif_orientation(decoded, exif_meta.orientation);

        let width = i32::try_from(oriented.width()).unwrap_or(0);
        let height = i32::try_from(oriented.height()).unwrap_or(0);

        let display_img = resize_to_max_width(&oriented, display_width);
        let thumb_img = resize_to_max_width(&oriented, thumb_width);

        let display_webp = encode_webp(&display_img)?;
        let thumb_webp = encode_webp(&thumb_img)?;

        Ok(ProcessedPhoto {
            width,
            height,
            taken_at: exif_meta.taken_at,
            display_webp,
            thumb_webp,
        })
    })
    .await
    .map_err(|err| laravel::Error::msg(err.to_string()))??;

    let display_path = format!("display/{}.webp", item.id);
    let thumbnail_path = format!("thumbnails/{}.webp", item.id);

    storage::put(&display_path, processed.display_webp).await?;
    storage::put(&thumbnail_path, processed.thumb_webp).await?;

    let taken_at = item.taken_at.or(processed.taken_at);

    update!(item {
        display_path: Some(display_path),
        thumbnail_path: Some(thumbnail_path),
        width: Some(processed.width),
        height: Some(processed.height),
        taken_at,
    })
    .await?;

    Ok(())
}

async fn process_video(item: &mut MediaItem, config: &MediaConfig) -> laravel::Result<()> {
    let work_dir = TempDirGuard::new(&format!("kosbiru-media-{}", item.id)).await?;

    let input_path = match storage::path(&item.original_path)? {
        Some(path) if path.exists() => path,
        _ => {
            let ext = Path::new(&item.original_path)
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("mp4");
            let temp_input = work_dir.path.join(format!("input.{ext}"));
            copy_storage_to_file(&item.original_path, &temp_input).await?;
            temp_input
        }
    };

    let input_str = input_path.to_string_lossy().into_owned();
    let probe = probe_video(&config.ffprobe_path, &input_str).await?;

    let thumb_local = work_dir.path.join("thumb.webp");
    let thumb_str = thumb_local.to_string_lossy().into_owned();
    let seek_secs = probe.duration_sec.map(|d| (d / 2).clamp(0, 3)).unwrap_or(0);

    let thumb_filter = format!("scale='min({},iw)':-2", config.thumb_width);
    let seek_arg = seek_secs.to_string();

    let thumb_result = Process::new([
        config.ffmpeg_path.as_str(),
        "-y",
        "-ss",
        &seek_arg,
        "-i",
        &input_str,
        "-frames:v",
        "1",
        "-vf",
        &thumb_filter,
        "-c:v",
        "libwebp",
        "-quality",
        "80",
        &thumb_str,
    ])
    .timeout(2.minutes())
    .run()
    .await?;

    if thumb_result.failed() || !thumb_local.exists() {
        Process::new([
            config.ffmpeg_path.as_str(),
            "-y",
            "-i",
            &input_str,
            "-frames:v",
            "1",
            "-vf",
            &thumb_filter,
            "-c:v",
            "libwebp",
            "-quality",
            "80",
            &thumb_str,
        ])
        .timeout(2.minutes())
        .run()
        .await?
        .ensure_successful()?;
    }

    let display_local = work_dir.path.join("display.mp4");
    let display_str = display_local.to_string_lossy().into_owned();
    let video_filter = format!("scale=-2:'min({},ih)'", config.video_max_height);

    Process::new([
        config.ffmpeg_path.as_str(),
        "-y",
        "-i",
        &input_str,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-vf",
        &video_filter,
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        &display_str,
    ])
    .timeout(10.minutes())
    .run()
    .await?
    .ensure_successful()?;

    let thumbnail_path = format!("thumbnails/{}.webp", item.id);
    let display_path = format!("display/{}.mp4", item.id);

    let thumb_bytes = tokio::fs::read(&thumb_local).await?;
    storage::put(&thumbnail_path, thumb_bytes).await?;

    stream_file_to_storage(&display_local, &display_path).await?;

    let taken_at = item.taken_at.or(probe.creation_time);

    update!(item {
        display_path: Some(display_path),
        thumbnail_path: Some(thumbnail_path),
        width: probe.width,
        height: probe.height,
        duration_sec: probe.duration_sec,
        taken_at,
    })
    .await?;

    Ok(())
}

pub async fn delete(item: MediaItem) -> laravel::Result<()> {
    let albums = Album::query().filter(Album::cover_media_id.eq(item.id)).get().await?;

    for mut album in albums {
        update!(album {
            cover_media_id: None::<u64>,
        })
        .await?;
    }

    delete_files(&item).await?;
    item.delete().await?;

    Ok(())
}

pub async fn delete_files(item: &MediaItem) -> laravel::Result<()> {
    storage::delete(&item.original_path).await?;
    if let Some(ref display) = item.display_path {
        storage::delete(display).await?;
    }
    if let Some(ref thumb) = item.thumbnail_path {
        storage::delete(thumb).await?;
    }

    Ok(())
}

async fn read_original_bytes(path: &str) -> laravel::Result<Vec<u8>> {
    let mut stream = storage::read_stream(path).await?;
    let mut buffer = Vec::new();
    while let Some(chunk) = stream.stream.try_next().await? {
        buffer.extend_from_slice(&chunk);
    }

    Ok(buffer)
}

async fn copy_storage_to_file(storage_path: &str, dest: &Path) -> laravel::Result<()> {
    let mut stream = storage::read_stream(storage_path).await?;
    let mut file = tokio::fs::File::create(dest).await?;
    while let Some(chunk) = stream.stream.try_next().await? {
        file.write_all(&chunk).await?;
    }
    file.flush().await?;
    Ok(())
}

struct ProcessedPhoto {
    width: i32,
    height: i32,
    taken_at: Option<Timestamp>,
    display_webp: Vec<u8>,
    thumb_webp: Vec<u8>,
}

struct ExifMetadata {
    orientation: u32,
    taken_at: Option<Timestamp>,
}

fn extract_exif_metadata(bytes: &[u8]) -> ExifMetadata {
    let mut reader = BufReader::new(Cursor::new(bytes));
    let Ok(exif) = exif::Reader::new().read_from_container(&mut reader) else {
        return ExifMetadata {
            orientation: 1,
            taken_at: None,
        };
    };

    let orientation = exif
        .get_field(exif::Tag::Orientation, exif::In::PRIMARY)
        .and_then(|f| f.value.get_uint(0))
        .unwrap_or(1);

    let taken_str = exif
        .get_field(exif::Tag::DateTimeOriginal, exif::In::PRIMARY)
        .or_else(|| exif.get_field(exif::Tag::DateTimeDigitized, exif::In::PRIMARY))
        .or_else(|| exif.get_field(exif::Tag::DateTime, exif::In::PRIMARY))
        .map(|f| f.display_value().to_string());

    let taken_at = taken_str.and_then(|raw| parse_exif_timestamp(&raw));

    ExifMetadata { orientation, taken_at }
}

fn parse_exif_timestamp(raw: &str) -> Option<Timestamp> {
    let trimmed = raw.trim();
    if trimmed.len() < 19 {
        return None;
    }

    let date_part = &trimmed[0..10].replace(':', "-");
    let time_part = &trimmed[11..19];
    let iso = format!("{date_part}T{time_part}Z");
    iso.parse::<Timestamp>().ok()
}

fn apply_exif_orientation(img: DynamicImage, orientation: u32) -> DynamicImage {
    match orientation {
        2 => img.fliph(),
        3 => img.rotate180(),
        4 => img.flipv(),
        5 => img.rotate90().fliph(),
        6 => img.rotate90(),
        7 => img.rotate270().fliph(),
        8 => img.rotate270(),
        _ => img,
    }
}

fn resize_to_max_width(img: &DynamicImage, max_width: u32) -> DynamicImage {
    if img.width() <= max_width {
        return img.clone();
    }

    let ratio = max_width as f64 / img.width() as f64;
    let new_height = ((img.height() as f64 * ratio).round() as u32).max(1);
    img.resize_exact(max_width, new_height, FilterType::Lanczos3)
}

fn encode_webp(img: &DynamicImage) -> laravel::Result<Vec<u8>> {
    let mut out = Vec::new();
    img.write_to(&mut Cursor::new(&mut out), ImageFormat::WebP)
        .map_err(|err| laravel::Error::msg(err.to_string()))?;
    Ok(out)
}

async fn stream_file_to_storage(source_path: &Path, storage_path: &str) -> laravel::Result<()> {
    let mut file = tokio::fs::File::open(source_path).await?;
    let stream = laravel::stream::stream! {
        let mut buf = vec![0u8; 64 * 1024];
        loop {
            match file.read(&mut buf).await {
                Ok(0) => break,
                Ok(n) => yield Ok::<Bytes, std::io::Error>(Bytes::copy_from_slice(&buf[..n])),
                Err(err) => {
                    yield Err(err);
                    break;
                }
            }
        }
    };
    storage::write_stream(storage_path, stream).await
}

struct VideoProbe {
    width: Option<i32>,
    height: Option<i32>,
    duration_sec: Option<i32>,
    creation_time: Option<Timestamp>,
}

#[derive(Deserialize)]
struct FfprobeOutput {
    #[serde(default)]
    streams: Vec<FfprobeStream>,
    format: Option<FfprobeFormat>,
}

#[derive(Deserialize)]
struct FfprobeStream {
    codec_type: Option<String>,
    width: Option<i32>,
    height: Option<i32>,
}

#[derive(Deserialize)]
struct FfprobeFormat {
    duration: Option<String>,
    tags: Option<FfprobeTags>,
}

#[derive(Deserialize)]
struct FfprobeTags {
    creation_time: Option<String>,
}

async fn probe_video(ffprobe_path: &str, input_path: &str) -> laravel::Result<VideoProbe> {
    let result = Process::new([
        ffprobe_path,
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        input_path,
    ])
    .timeout(30.seconds())
    .run()
    .await?
    .ensure_successful()?;

    let parsed: FfprobeOutput = serde_json::from_str(&result.output())?;
    let video_stream = parsed
        .streams
        .into_iter()
        .find(|s| s.codec_type.as_deref() == Some("video"));

    let duration_sec = parsed
        .format
        .as_ref()
        .and_then(|f| f.duration.as_deref())
        .and_then(|d| d.parse::<f64>().ok())
        .map(|s| s.round() as i32);

    let creation_time = parsed
        .format
        .as_ref()
        .and_then(|f| f.tags.as_ref())
        .and_then(|t| t.creation_time.as_deref())
        .and_then(|s| s.parse::<Timestamp>().ok());

    Ok(VideoProbe {
        width: video_stream.as_ref().and_then(|s| s.width),
        height: video_stream.as_ref().and_then(|s| s.height),
        duration_sec,
        creation_time,
    })
}

fn detect_media_type(file: &UploadedFile) -> laravel::Result<MediaType> {
    if let Some(mime) = file.content_type() {
        if mime.starts_with("image/") {
            return Ok(MediaType::Photo);
        }
        if mime.starts_with("video/") {
            return Ok(MediaType::Video);
        }
    }

    if let Some(ext) = file.extension() {
        if is_video_ext(ext) {
            return Ok(MediaType::Video);
        }
        if is_image_ext(ext) {
            return Ok(MediaType::Photo);
        }
    }

    let client_ext = Path::new(file.client_name())
        .extension()
        .and_then(|e| e.to_str())
        .map(str::to_lowercase)
        .unwrap_or_default();

    if is_video_ext(&client_ext) {
        return Ok(MediaType::Video);
    }

    if is_image_ext(&client_ext) {
        return Ok(MediaType::Photo);
    }

    Err(laravel::Error::msg(
        "Unsupported media format; upload an image or video.",
    ))
}

pub fn is_supported_media_meta(filename: &str, mime_type: Option<&str>) -> bool {
    if mime_type.is_some_and(|m| m.starts_with("image/") || m.starts_with("video/")) {
        return true;
    }

    Path::new(filename)
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|ext| is_image_ext(ext) || is_video_ext(ext))
}

fn is_video_ext(ext: &str) -> bool {
    matches!(
        ext.to_ascii_lowercase().as_str(),
        "mp4" | "mov" | "m4v" | "webm" | "mkv" | "avi"
    )
}

fn is_image_ext(ext: &str) -> bool {
    matches!(
        ext.to_ascii_lowercase().as_str(),
        "jpg" | "jpeg" | "png" | "webp" | "gif" | "bmp"
    )
}

fn sanitize_filename(name: &str) -> String {
    let base = Path::new(name).file_name().and_then(|n| n.to_str()).unwrap_or("upload");
    let cleaned: String = base
        .chars()
        .filter(|c| !c.is_control() && *c != '/' && *c != '\\')
        .take(180)
        .collect();

    if cleaned.is_empty() {
        "upload".to_owned()
    } else {
        cleaned
    }
}

struct TempDirGuard {
    path: PathBuf,
}

impl TempDirGuard {
    async fn new(prefix: &str) -> laravel::Result<Self> {
        let dir = std::env::temp_dir().join(format!("{prefix}-{}", str::uuid7()));
        tokio::fs::create_dir_all(&dir).await?;
        Ok(Self { path: dir })
    }
}

impl Drop for TempDirGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.path);
    }
}
