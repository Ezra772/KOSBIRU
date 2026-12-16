use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct MediaConfig {
    #[env("FFMPEG_PATH", default = "ffmpeg")]
    pub ffmpeg_path: String,
    #[env("FFPROBE_PATH", default = "ffprobe")]
    pub ffprobe_path: String,
    #[env("MEDIA_ENGINE_SECRET")]
    pub engine_secret: Option<String>,
    #[env("MEDIA_THUMB_WIDTH", default = 600)]
    pub thumb_width: u32,
    #[env("MEDIA_DISPLAY_WIDTH", default = 1920)]
    pub display_width: u32,
    #[env("MEDIA_VIDEO_MAX_HEIGHT", default = 1080)]
    pub video_max_height: u32,
}
