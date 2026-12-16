use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Album, User};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum MediaType {
    Photo,
    Video,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ProcessingStatus {
    Pending,
    Processing,
    Ready,
    Failed,
}

#[model]
pub struct MediaItem {
    pub id: u64,
    pub album_id: u64,
    #[column("type")]
    pub media_type: MediaType,
    pub original_filename: String,
    pub caption: Option<String>,
    pub taken_at: Option<Timestamp>,
    pub original_path: String,
    pub display_path: Option<String>,
    pub thumbnail_path: Option<String>,
    pub mime_type: Option<String>,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub duration_sec: Option<i32>,
    #[default]
    pub file_size: i64,
    #[default]
    pub processing_status: ProcessingStatus,
    pub processing_error: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub album: BelongsTo<Album>,
}

pub struct MediaItemPolicy;

#[policy]
impl MediaItemPolicy {
    pub fn manage(user: &User) -> bool {
        user.is_admin
    }

    pub fn update(user: &User, _media_item: &MediaItem) -> bool {
        user.is_admin
    }

    pub fn delete(user: &User, _media_item: &MediaItem) -> bool {
        user.is_admin
    }
}

#[factory(MediaItem)]
pub struct MediaItemFactory;

impl MediaItemFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<MediaItem> {
        let idx = fake.unique().number::<u32>(1000..999999);

        create!(MediaItem {
            album: Album::factory(),
            media_type: MediaType::Photo,
            original_filename: format!("moment-{idx}.jpg"),
            caption: Some(fake.sentence()),
            taken_at: Some(laravel::now()),
            original_path: format!("originals/moment-{idx}.jpg"),
            display_path: Some(format!("display/moment-{idx}.webp")),
            thumbnail_path: Some(format!("thumbnails/moment-{idx}.webp")),
            mime_type: Some("image/jpeg".to_owned()),
            width: Some(1920),
            height: Some(1080),
            duration_sec: None::<i32>,
            file_size: 245_760,
            processing_status: ProcessingStatus::Ready,
        })
    }

    pub fn video(self) -> Self {
        self.state(|item, fake| {
            let idx = fake.unique().number::<u32>(1000..999999);

            item.media_type(MediaType::Video)
                .original_filename(format!("clip-{idx}.mp4"))
                .original_path(format!("originals/clip-{idx}.mp4"))
                .display_path(Some(format!("display/clip-{idx}.mp4")))
                .thumbnail_path(Some(format!("thumbnails/clip-{idx}.webp")))
                .mime_type(Some("video/mp4".to_owned()))
                .duration_sec(Some(42))
                .file_size(4_194_304)
        })
    }

    pub fn pending(self) -> Self {
        self.state(|item, _| {
            item.processing_status(ProcessingStatus::Pending)
                .display_path(None::<String>)
                .thumbnail_path(None::<String>)
        })
    }

    pub fn failed(self) -> Self {
        self.state(|item, _| {
            item.processing_status(ProcessingStatus::Failed)
                .processing_error(Some("FFmpeg exited with status 1".to_owned()))
        })
    }
}
