use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct LiveKit {
    /// The WebSocket URL browsers connect to.
    #[env("LIVEKIT_URL", required)]
    pub url: String,

    #[env("LIVEKIT_API_KEY", required)]
    pub api_key: String,

    #[env("LIVEKIT_API_SECRET", required)]
    pub api_secret: String,
}
