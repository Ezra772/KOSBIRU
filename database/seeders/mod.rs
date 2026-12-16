use laravel::db::seeder;
use laravel::model::{create, update};

use crate::models::{SiteSettings, User};

/// Seed the Admin account and default site settings.
#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let email = std::env::var("ADMIN_EMAIL").unwrap_or_else(|_| "admin@kosbiru.local".to_owned());
    let name = std::env::var("ADMIN_NAME").unwrap_or_else(|_| "Admin Kos Biru".to_owned());
    let password = std::env::var("ADMIN_PASSWORD").unwrap_or_else(|_| "kosbiru-admin".to_owned());

    if let Some(mut admin) = User::first_where(User::email.eq(&email)).await? {
        if !admin.is_admin {
            update!(admin { is_admin: true }).await?;
        }
    } else {
        create!(User {
            name,
            email,
            email_verified_at: Some(laravel::now()),
            is_admin: true,
            password,
        })
        .await?;
    }

    let settings = SiteSettings::load().await?;
    settings.save().await?;

    Ok(())
}
