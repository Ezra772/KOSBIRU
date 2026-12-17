use app::models::User;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_from_admin_dashboard(app: Application) {
    app.get("/kosbiru/admin")
        .await
        .assert_redirect_to("/kosbiru/admin/login");
}

#[laravel::test]
async fn public_registration_is_not_available(app: Application) {
    app.get("/kosbiru/register").await.assert_not_found();
    app.post("/kosbiru/register")
        .form([("email", "test@example.com")])
        .await
        .assert_not_found();
}

#[laravel::test]
async fn non_admin_user_cannot_access_admin_cms(app: Application) -> laravel::Result<()> {
    let member = create!(User::factory() { password: "secret-password" }).await?;

    app.post("/kosbiru/admin/login")
        .form([("email", member.email.as_str()), ("password", "secret-password")])
        .await
        .assert_invalid(&["email"])
        .assert_guest();

    app.get("/kosbiru/admin").acting_as(&member).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn admin_can_log_in_access_dashboard_and_log_out(app: Application) -> laravel::Result<()> {
    let admin = create!(User::factory().admin() { password: "secret-password" }).await?;

    let login = app
        .post("/kosbiru/admin/login")
        .form([("email", admin.email.as_str()), ("password", "secret-password")])
        .await;

    login
        .assert_redirect_to("/kosbiru/admin")
        .assert_authenticated_as(&admin);

    app.get("/kosbiru/admin")
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Dashboard")
        .has("stats");

    app.post("/kosbiru/admin/logout")
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/kosbiru/")
        .assert_guest();

    Ok(())
}
