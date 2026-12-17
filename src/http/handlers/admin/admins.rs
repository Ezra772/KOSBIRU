use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{User, UserPolicy};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreAdmin {
    #[validate(required, max_length(120))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email))]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

pub async fn index() -> laravel::Result<Page> {
    let admins = User::query()
        .filter(User::is_admin.eq(true))
        .order_by(User::id.asc())
        .get()
        .await?;

    Ok(inertia::render("Admin/Admins/Index", props! { admins }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<StoreAdmin>,
) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::manage, ()).await?;

    let created = create!(User {
        name: &form.name,
        email: &form.email,
        email_verified_at: Some(laravel::now()),
        is_admin: true,
        password: &form.password,
    })
    .await?;

    inertia::flash("toast", format!("Admin \"{}\" berhasil ditambahkan.", created.name))?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(user): Authenticated<User>, target: User) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::delete, &target).await?;
    laravel::abort_unless(target.is_admin, 404)?;

    let name = target.name.clone();
    target.delete().await?;

    inertia::flash("toast", format!("Admin \"{name}\" dihapus."))?;

    Ok(Redirect::back())
}

