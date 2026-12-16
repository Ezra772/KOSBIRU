use laravel::model::update;
use laravel::queue::{Queueable, job};

use crate::actions;
use crate::models::{MediaItem, ProcessingStatus};

#[derive(Queueable)]
pub struct ProcessMediaItem {
    pub media_item_id: u64,
}

#[job]
impl ProcessMediaItem {
    pub async fn handle(self) -> laravel::Result<()> {
        let Some(mut item) = MediaItem::find(self.media_item_id).await? else {
            return Ok(());
        };

        update!(item {
            processing_status: ProcessingStatus::Processing,
            processing_error: None::<String>,
        })
        .await?;

        if let Err(err) = actions::media::process(&mut item).await {
            let message = err.to_string();
            let _ = update!(item {
                processing_status: ProcessingStatus::Failed,
                processing_error: Some(message),
            })
            .await;

            return Err(err);
        }

        update!(item {
            processing_status: ProcessingStatus::Ready,
            processing_error: None::<String>,
        })
        .await?;

        Ok(())
    }
}
