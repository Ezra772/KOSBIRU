use std::collections::HashMap;

use laravel::auth::policy;
use laravel::model::{model, row};
use serde::{Deserialize, Serialize};

use crate::models::User;

pub const KEY_ALLOW_DOWNLOAD: &str = "allow_download";
pub const KEY_ALLOW_INDEXING: &str = "allow_indexing";
pub const KEY_WELCOME_TITLE: &str = "welcome_title";
pub const KEY_WELCOME_TEXT: &str = "welcome_text";

#[model]
pub struct SiteSetting {
    pub id: u64,
    pub key: String,
    pub value: Option<String>,
    pub created_at: laravel::time::Timestamp,
    pub updated_at: laravel::time::Timestamp,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SiteSettings {
    pub allow_download: bool,
    pub allow_indexing: bool,
    pub welcome_title: String,
    pub welcome_text: String,
}

impl Default for SiteSettings {
    fn default() -> Self {
        Self {
            allow_download: true,
            allow_indexing: false,
            welcome_title: "Kos Biru".to_owned(),
            welcome_text: "Arsip foto dan video momen satu circle Kos Biru. Buka kenangan terbaik kapan saja."
                .to_owned(),
        }
    }
}

impl SiteSettings {
    pub async fn load() -> laravel::Result<Self> {
        let rows = SiteSetting::all().await?;
        let map: HashMap<String, Option<String>> = rows.into_iter().map(|s| (s.key, s.value)).collect();

        let defaults = Self::default();

        let parse_bool = |key: &str, fallback: bool| -> bool {
            map.get(key)
                .and_then(|v| v.as_deref())
                .map(|v| matches!(v, "true" | "1" | "yes"))
                .unwrap_or(fallback)
        };

        let parse_str = |key: &str, fallback: String| -> String {
            map.get(key)
                .and_then(|v| v.as_ref())
                .filter(|v| !v.trim().is_empty())
                .cloned()
                .unwrap_or(fallback)
        };

        Ok(Self {
            allow_download: parse_bool(KEY_ALLOW_DOWNLOAD, defaults.allow_download),
            allow_indexing: parse_bool(KEY_ALLOW_INDEXING, defaults.allow_indexing),
            welcome_title: parse_str(KEY_WELCOME_TITLE, defaults.welcome_title),
            welcome_text: parse_str(KEY_WELCOME_TEXT, defaults.welcome_text),
        })
    }

    pub async fn save(&self) -> laravel::Result<()> {
        let now = laravel::now();
        let pairs = [
            (
                KEY_ALLOW_DOWNLOAD,
                if self.allow_download { "true" } else { "false" }.to_owned(),
            ),
            (
                KEY_ALLOW_INDEXING,
                if self.allow_indexing { "true" } else { "false" }.to_owned(),
            ),
            (KEY_WELCOME_TITLE, self.welcome_title.clone()),
            (KEY_WELCOME_TEXT, self.welcome_text.clone()),
        ];

        let rows = pairs.map(|(key, value)| {
            row!(SiteSetting {
                key: key.to_owned(),
                value: Some(value),
                created_at: now.clone(),
                updated_at: now.clone(),
            })
        });

        SiteSetting::upsert(rows, [SiteSetting::key], (SiteSetting::value, SiteSetting::updated_at)).await?;

        Ok(())
    }
}

pub struct SiteSettingPolicy;

#[policy]
impl SiteSettingPolicy {
    pub fn manage(user: &User) -> bool {
        user.is_admin
    }
}
