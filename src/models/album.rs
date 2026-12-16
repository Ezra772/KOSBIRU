use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;

use crate::models::{MediaItem, User};

#[model]
pub struct Album {
    pub id: u64,
    pub title: String,
    pub slug: String,
    pub description: Option<String>,
    pub cover_media_id: Option<u64>,
    pub event_date: Option<Date>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub media_items: HasMany<MediaItem>,
    #[belongs_to(foreign_key = "cover_media_id")]
    pub cover_media: BelongsTo<Option<MediaItem>>,
}

pub struct AlbumPolicy;

#[policy]
impl AlbumPolicy {
    pub fn manage(user: &User) -> bool {
        user.is_admin
    }

    pub fn update(user: &User, _album: &Album) -> bool {
        user.is_admin
    }

    pub fn delete(user: &User, _album: &Album) -> bool {
        user.is_admin
    }
}

#[factory(Album)]
pub struct AlbumFactory;

impl AlbumFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Album> {
        let title = fake.words(2);
        let slug = format!("{}-{}", title.slug(), fake.unique().number::<u32>(1000..99999));

        create!(Album {
            title,
            slug,
            description: Some(fake.sentence()),
            event_date: Some(laravel::now().in_tz("UTC").unwrap().date()),
        })
    }
}
