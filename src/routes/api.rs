use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::internal_media;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));
    route.post("/internal/media/{media_item}/process", internal_media::process);
}
