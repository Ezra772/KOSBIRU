use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::jobs::ProcessMediaItem;
use crate::models::{MediaItem, MediaItemPolicy, ProcessingStatus, User};

pub async fn store(Authenticated(user): Authenticated<User>, mut media_item: MediaItem) -> laravel::Result<Redirect> {
    user.authorize(MediaItemPolicy::update, &media_item).await?;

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

    inertia::flash("toast", "Media dimasukkan ulang ke antrean pemrosesan.")?;

    Ok(Redirect::back())
}
