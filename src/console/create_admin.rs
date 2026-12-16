use laravel::console::{Console, command};
use laravel::model::{create, update};

use crate::models::User;

/// Create or update the Kos Biru Admin account.
#[command("admin:create")]
pub async fn create_admin(
    /// Admin email address.
    #[arg(long, default_value = "admin@kosbiru.local")]
    email: String,
    /// Admin display name.
    #[arg(long, default_value = "Admin Kos Biru")]
    name: String,
    /// Admin password (minimum 8 characters).
    #[arg(long)]
    password: String,
    console: &mut Console,
) -> laravel::Result<u8> {
    if password.chars().count() < 8 {
        console.error("Password must be at least 8 characters.");
        return Ok(1);
    }

    let email = email.trim().to_lowercase();

    if let Some(mut existing) = User::first_where(User::email.eq(&email)).await? {
        update!(existing {
            name: &name,
            password: &password,
            is_admin: true,
        })
        .await?;

        console.success(format!("Updated Admin account: {email}"));
        return Ok(0);
    }

    create!(User {
        name,
        email: &email,
        email_verified_at: Some(laravel::now()),
        is_admin: true,
        password: &password,
    })
    .await?;

    console.success(format!("Created Admin account: {email}"));
    Ok(0)
}
