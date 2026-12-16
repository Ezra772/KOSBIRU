use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{SiteSettingPolicy, SiteSettings, User};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateSiteSettings {
    #[serde(default)]
    pub allow_download: bool,
    #[serde(default)]
    pub allow_indexing: bool,
    #[validate(required, max_length(120))]
    pub welcome_title: String,
    #[validate(required, max_length(600))]
    pub welcome_text: String,
}

pub async fn edit() -> laravel::Result<Page> {
    let settings = SiteSettings::load().await?;

    Ok(inertia::render("Admin/Settings", props! { settings }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<UpdateSiteSettings>,
) -> laravel::Result<Redirect> {
    user.authorize(SiteSettingPolicy::manage, ()).await?;

    let settings = SiteSettings {
        allow_download: form.allow_download,
        allow_indexing: form.allow_indexing,
        welcome_title: form.welcome_title,
        welcome_text: form.welcome_text,
    };

    settings.save().await?;

    inertia::flash("toast", "Pengaturan situs berhasil disimpan.")?;

    Ok(Redirect::back())
}
