use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Facing, Position, Space, SpacePolicy, User};

#[laravel::auth::page(home)]
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let spaces = user.spaces().query().order_by(Space::name).get().await?;

    Ok(inertia::render("Spaces/Index", props! { spaces }))
}

pub async fn show(Authenticated(user): Authenticated<User>, space: Space) -> laravel::Result<Page> {
    user.authorize(SpacePolicy::view, &space).await?;

    let positions = Position::query().filter(Position::space_id.eq(space.id)).get().await?;

    let mine = positions.iter().find(|position| position.user_id == user.id);

    let me = json!({
        "id": user.id,
        "name": user.name,
        "sprite": user.avatar_sprite,
        "x": mine.map_or(space.spawn_x, |position| position.x),
        "y": mine.map_or(space.spawn_y, |position| position.y),
        "facing": mine.map_or(Facing::Down, |position| position.facing),
    });

    let map_url = format!("/{}", space.map_path);
    let can_manage = user.can(SpacePolicy::manage, &space).await?;

    Ok(inertia::render(
        "Spaces/Show",
        props! { space, map_url, me, positions, can_manage },
    ))
}
