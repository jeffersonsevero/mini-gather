use laravel::db::seeder;
use laravel::model::{create, joined};

use crate::models::{Space, SpaceMember, SpaceRole, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let ana = create!(User::factory() {
        name: "Ana",
        email: "ana@example.com",
        avatar_sprite: "blue",
    })
    .await?;

    let bruno = create!(User::factory() {
        name: "Bruno",
        email: "bruno@example.com",
        avatar_sprite: "green",
    })
    .await?;

    let office = create!(Space {
        slug: "escritorio",
        name: "Escritório",
        map_path: "maps/escritorio.json",
        spawn_x: 5,
        spawn_y: 5,
    })
    .await?;

    office
        .members()
        .attach([
            (&ana, joined!(SpaceMember { role: SpaceRole::Owner })),
            (
                &bruno,
                joined!(SpaceMember {
                    role: SpaceRole::Member
                }),
            ),
        ])
        .await?;

    Ok(())
}
