use laravel::broadcast::{Channels, Member};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Space, User};

pub fn routes(channel: &mut Channels) {
    channel.presence("space.{space}", space);
}

async fn space(space: Space, user: Authenticated<User>) -> laravel::Result<Option<Member>> {
    if !space.has_member(&user).await? {
        return Ok(None);
    }

    Ok(Some(Member::new(
        user.id.to_string(),
        json!({ "id": user.id, "name": user.name, "sprite": user.avatar_sprite }),
    )?))
}
