use laravel::config::Section;
use laravel::prelude::*;
use livekit_api::access_token::{AccessToken, VideoGrants};
use serde_json::{Value, json};

use crate::config::services::LiveKit;
use crate::models::{Space, SpacePolicy, User};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    space: Space,
    livekit: Section<LiveKit>,
) -> laravel::Result<Json<Value>> {
    user.authorize(SpacePolicy::view, &space).await?;

    let token = AccessToken::with_api_key(&livekit.api_key, &livekit.api_secret)
        .with_identity(&user.id.to_string())
        .with_name(&user.name)
        .with_grants(VideoGrants {
            room_join: true,
            room: room_name(&space),
            can_publish: Some(true),
            can_subscribe: Some(true),
            can_publish_data: Some(false),
            can_publish_sources: ["camera", "microphone", "screen_share", "screen_share_audio"]
                .map(String::from)
                .to_vec(),
            ..Default::default()
        })
        .to_jwt()?;

    Ok(Json(json!({ "url": livekit.url, "token": token })))
}

pub fn room_name(space: &Space) -> String {
    format!("space-{}", space.id)
}
