use laravel::model::row;
use laravel::prelude::*;

use crate::models::{Facing, Position, Space, SpacePolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct NewPosition {
    #[validate(min_value(0), max_value(1000))]
    pub x: i32,
    #[validate(min_value(0), max_value(1000))]
    pub y: i32,
    pub facing: Facing,
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    space: Space,
    Valid(input): Valid<NewPosition>,
) -> laravel::Result<StatusCode> {
    user.authorize(SpacePolicy::view, &space).await?;

    Position::upsert(
        row!([Position {
            space: &space,
            user: &user,
            x: input.x,
            y: input.y,
            facing: input.facing,
        }]),
        [Position::space_id, Position::user_id],
        (Position::x, Position::y, Position::facing),
    )
    .await?;

    Ok(StatusCode::NO_CONTENT)
}
