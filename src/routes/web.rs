use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::head::{Head, Robots};
use laravel::http::middleware::{LimitUploads, Timeout};
use laravel::prelude::*;
use laravel::routing::{Action, resource};

use crate::http::handlers::admin::{
    admins as admin_admins, albums as admin_albums, auth as admin_auth, chunked_uploads, dashboard,
    media as admin_media, media_reprocesses, settings,
};
use crate::http::handlers::{albums, gallery, media_files};
use crate::http::middleware::ensure_admin;

pub fn routes(route: &mut Router) {
    // App ini nangkring di /kosbiru/ di ejra.my.id — prefix NATIVE di routing
    // supaya SEMUA url (inertia page.url, redirect, auth, form action) lahir bener.
    route.prefix("/kosbiru").group(|route| {
        route.get("/", gallery::index);
        route.get("/albums", albums::index);
        route.get("/albums/{album:slug}", albums::show);

        route.get("/media/{media_item}/thumb", media_files::thumb);
        route.get("/media/{media_item}/stream", media_files::stream);
        route.get("/media/{media_item}/download", media_files::download);

        route
            .with_head(Head::new().robots(Robots::None))
            .prefix("/admin")
            .group(|route| {
                route.middleware(RedirectIfAuthenticated).group(|route| {
                    route.get("/login", admin_auth::show_login);
                    route.post("/login", admin_auth::login);
                });

                route.middleware((Authenticate, ensure_admin)).group(|route| {
                    route.post("/logout", admin_auth::logout);
                    route.get("/", dashboard::show);

                    {
                        use admin_albums as albums;
                        resource!(albums).except([Action::Create, Action::Show]);
                    }

                    route.get("/media", admin_media::index);
                    route
                        .post("/media", admin_media::store)
                        .middleware((LimitUploads::megabytes(512), Timeout::after(5.minutes())));
                    route.patch("/media/{media_item}", admin_media::update);
                    route.delete("/media/{media_item}", admin_media::destroy);
                    route.post("/media/{media_item}/reprocess", media_reprocesses::store);

                    route.post("/uploads/init", chunked_uploads::init);
                    route
                        .post("/uploads/{upload_id}/chunk", chunked_uploads::store_chunk)
                        .middleware((LimitUploads::megabytes(64), Timeout::after(2.minutes())));
                    route
                        .post("/uploads/{upload_id}/complete", chunked_uploads::complete)
                        .middleware(Timeout::after(5.minutes()));

                    route.get("/admins", admin_admins::index);
                    route.post("/admins", admin_admins::store);
                    route.delete("/admins/{user}", admin_admins::destroy);

                    route.get("/settings", settings::edit);
                    route.put("/settings", settings::update);
                });
            });
    }); // /kosbiru

    route.fallback(async || laravel::abort(404));
}
