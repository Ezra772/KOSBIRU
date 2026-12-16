use laravel::model::update;
use laravel::prelude::*;

use crate::config::media::MediaConfig;
use crate::jobs::ProcessMediaItem;
use crate::models::{MediaItem, ProcessingStatus};

pub async fn process(mut media_item: MediaItem, request: Request) -> laravel::Result<Response> {
    let config = laravel::config().section::<MediaConfig>().clone();
    let expected = config
        .engine_secret
        .as_deref()
        .filter(|s| !s.is_empty())
        .or_abort(403)?;

    let provided = request.header("x-media-engine-secret");
    laravel::abort_unless(provided == Some(expected), 403)?;

    update!(media_item {
        processing_status: ProcessingStatus::Pending,
        processing_error: None::<String>,
    })
    .await?;

    ProcessMediaItem {
        media_item_id: media_item.id,
    }
    .dispatch()
    .await?;

    Ok(Json(serde_json::json!({
        "queued": true,
        "media_item_id": media_item.id,
    }))
    .into_response())
}
