use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page};
use laravel::prelude::*;
use laravel::rate_limit::Limit;
use laravel::validation::invalid;

use crate::http::handlers::admin::dashboard;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct AdminLogin {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
}

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Admin/Login", ())
}

pub async fn login(auth: Auth<User>, Valid(form): Valid<AdminLogin>) -> laravel::Result<Redirect> {
    let user = auth
        .attempt(&form.email, &form.password)
        .remember(form.remember)
        .throttle(Limit::per_minute(5))
        .await?;

    if !user.is_admin {
        auth.logout().await?;
        invalid!(email => "Akun ini tidak memiliki akses Admin.");
    }

    Ok(Redirect::intended(dashboard::show, ()))
}

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/kosbiru/"))
}
