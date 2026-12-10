use laravel::model::{create, joined};
use laravel::str;

use crate::models::{Space, SpaceMember, SpaceRole, User};

const SPRITES: [&str; 6] = ["blue", "green", "red", "purple", "orange", "teal"];

pub struct Added {
    pub user: User,
    /// Set only when the account was created, so the password can be handed over once...
    pub temporary_password: Option<String>,
}

pub async fn add(space: &Space, name: &str, email: &str, role: SpaceRole) -> laravel::Result<Added> {
    let (user, temporary_password) = match User::first_where(User::email.eq(email)).await? {
        Some(user) => (user, None),
        None => {
            let password = str::password(16);
            let user = create!(User {
                name,
                email,
                password: &password,
                avatar_sprite: sprite_for(email),
            })
            .await?;

            (user, Some(password))
        }
    };

    if !space.has_member(&user).await? {
        space
            .members()
            .attach((&user, joined!(SpaceMember { role })))
            .await?;
    }

    Ok(Added {
        user,
        temporary_password,
    })
}

fn sprite_for(email: &str) -> &'static str {
    let hash = email.bytes().fold(0usize, |hash, byte| hash.wrapping_mul(31).wrapping_add(byte as usize));

    SPRITES[hash % SPRITES.len()]
}
