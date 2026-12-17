use std::path::PathBuf;

use laravel::http::UploadedFile;
use laravel::prelude::*;
use laravel::storage;
use laravel::str;
use laravel::validation::invalid;
use serde::{Deserialize, Serialize};
use tokio::io::AsyncWriteExt;

use crate::actions;
use crate::models::{Album, MediaItemPolicy, User};

#[derive(Serialize, Deserialize)]
struct ChunkUploadMeta {
    album_id: u64,
    filename: String,
    total_size: u64,
    mime_type: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct InitChunkUpload {
    #[validate(required, exists(Album::id))]
    pub album_id: u64,
    #[validate(required, max_length(255))]
    pub filename: String,
    #[validate(required, min_value(1), max_value(2_147_483_648))]
    pub total_size: u64,
    #[validate(max_length(120))]
    pub mime_type: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct StoreChunk {
    #[validate(min_value(0))]
    pub index: u32,
    #[validate(required, file)]
    pub chunk: UploadedFile,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CompleteChunkUpload {
    #[validate(max_length(500))]
    pub caption: Option<String>,
    #[validate(required, min_value(1))]
    pub total_chunks: u32,
}

pub async fn init(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<InitChunkUpload>,
) -> laravel::Result<Response> {
    user.authorize(MediaItemPolicy::manage, ()).await?;

    if !actions::media::is_supported_media_meta(&form.filename, form.mime_type.as_deref()) {
        invalid!(filename => "Format file tidak didukung. Unggah gambar atau video.");
    }

    let upload_id = str::uuid7().to_string();
    let meta = ChunkUploadMeta {
        album_id: form.album_id,
        filename: form.filename,
        total_size: form.total_size,
        mime_type: form.mime_type,
    };

    let meta_path = format!("chunks/{upload_id}/meta.json");
    storage::disk("local")?
        .put(&meta_path, serde_json::to_vec(&meta)?)
        .await?;

    Ok(Json(serde_json::json!({ "upload_id": upload_id })).into_response())
}

pub async fn store_chunk(
    Authenticated(user): Authenticated<User>,
    Params(upload_id): Params<String>,
    Valid(form): Valid<StoreChunk>,
) -> laravel::Result<Response> {
    user.authorize(MediaItemPolicy::manage, ()).await?;
    validate_upload_id(&upload_id)?;

    let local = storage::disk("local")?;
    let meta_path = format!("chunks/{upload_id}/meta.json");
    laravel::abort_unless(local.exists(&meta_path).await?, 404)?;

    let part_name = format!("{:06}.part", form.index);
    let dir = format!("chunks/{upload_id}");
    form.chunk.store_as(&dir, &part_name).disk("local").await?;

    Ok(Json(serde_json::json!({ "ok": true, "index": form.index })).into_response())
}

pub async fn complete(
    Authenticated(user): Authenticated<User>,
    Params(upload_id): Params<String>,
    Valid(form): Valid<CompleteChunkUpload>,
) -> laravel::Result<Response> {
    user.authorize(MediaItemPolicy::manage, ()).await?;
    validate_upload_id(&upload_id)?;

    let local = storage::disk("local")?;
    let dir = format!("chunks/{upload_id}");
    let meta_path = format!("{dir}/meta.json");
    laravel::abort_unless(local.exists(&meta_path).await?, 404)?;

    let meta: ChunkUploadMeta = local.json(&meta_path).await?;
    let album = Album::find_or_fail(meta.album_id).await?;

    let temp_file = std::env::temp_dir().join(format!("kosbiru-merge-{upload_id}"));
    assemble_chunks(&local, &dir, form.total_chunks, &temp_file).await?;

    let result =
        actions::media::ingest_local_file(&album, &temp_file, meta.filename, form.caption, meta.mime_type).await;

    let _ = tokio::fs::remove_file(&temp_file).await;
    let _ = local.delete_directory(&dir).await;

    let item = result?;

    Ok(Json(serde_json::json!({ "media_item": item })).into_response())
}

async fn assemble_chunks(
    local: &laravel::storage::Disk,
    dir: &str,
    total_chunks: u32,
    dest: &PathBuf,
) -> laravel::Result<()> {
    let mut out = tokio::fs::File::create(dest).await?;

    for idx in 0..total_chunks {
        let part_path = format!("{dir}/{idx:06}.part");
        let Some(disk_part) = local.path(&part_path)? else {
            return Err(laravel::Error::msg("Chunk disk is not local"));
        };
        if !disk_part.exists() {
            laravel::abort!(422, format!("Missing chunk {idx}"));
        }

        let bytes = tokio::fs::read(&disk_part).await?;
        out.write_all(&bytes).await?;
    }

    out.flush().await?;
    Ok(())
}

fn validate_upload_id(upload_id: &str) -> laravel::Result<()> {
    let valid = upload_id.len() == 36 && upload_id.chars().all(|c| c.is_ascii_hexdigit() || c == '-');
    laravel::abort_unless(valid, 404)?;
    Ok(())
}
