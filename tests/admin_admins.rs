use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn admin_can_view_and_create_new_admin_who_can_log_in(app: Application) -> laravel::Result<()> {
    let admin = User::factory()
        .admin()
        .state(|u, _| u.name("Ejra").email("ejra@kosbiru.local"))
        .create()
        .await?;

    let index = app.get("/kosbiru/admin/admins").acting_as(&admin).await;
    index
        .assert_ok()
        .assert_inertia()
        .component("Admin/Admins/Index")
        .has("admins");

    app.post("/kosbiru/admin/admins")
        .acting_as(&admin)
        .form([
            ("name", "Admin Kedua"),
            ("email", "Admin2@KosBiru.local"),
            ("password", "rahasia-123"),
            ("password_confirmation", "rahasia-123"),
        ])
        .await
        .assert_redirect();

    let created = User::first_where(User::email.eq("admin2@kosbiru.local"))
        .await?
        .expect("new admin user should exist");
    assert!(created.is_admin);
    assert_eq!(created.name, "Admin Kedua");

    let login = app
        .post("/kosbiru/admin/login")
        .form([("email", "admin2@kosbiru.local"), ("password", "rahasia-123")])
        .await;
    login
        .assert_redirect_to("/kosbiru/admin")
        .assert_authenticated_as(&created);

    app.get("/kosbiru/admin").with_cookies_from(&login).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn admin_creation_validates_duplicate_email_and_password_confirmation(app: Application) -> laravel::Result<()> {
    let admin = User::factory()
        .admin()
        .state(|u, _| u.email("ejra@kosbiru.local"))
        .create()
        .await?;

    app.post("/kosbiru/admin/admins")
        .acting_as(&admin)
        .header("Accept", "application/json")
        .json(json!({
            "name": "Duplikat",
            "email": "ejra@kosbiru.local",
            "password": "short",
            "password_confirmation": "different",
        }))
        .await
        .assert_status(422)
        .assert_invalid(&["email", "password"]);

    Ok(())
}

#[laravel::test]
async fn admin_can_delete_other_admin_but_not_self_and_guests_or_members_are_blocked(
    app: Application,
) -> laravel::Result<()> {
    let admin_a = User::factory().admin().create().await?;
    let admin_b = User::factory().admin().create().await?;
    let non_admin = User::factory().create().await?;

    app.post("/kosbiru/admin/admins")
        .acting_as(&non_admin)
        .form([
            ("name", "Blocked"),
            ("email", "blocked@kosbiru.local"),
            ("password", "rahasia-123"),
            ("password_confirmation", "rahasia-123"),
        ])
        .await
        .assert_status(403);

    app.delete(format!("/kosbiru/admin/admins/{}", admin_a.id))
        .acting_as(&admin_a)
        .await
        .assert_status(403);

    app.delete(format!("/kosbiru/admin/admins/{}", admin_b.id))
        .acting_as(&admin_a)
        .await
        .assert_redirect();

    app.assert_model_missing(&admin_b).await;

    Ok(())
}
