use app::models::{Facing, Position, Space, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_sent_to_login(app: Application) {
    app.get("/spaces").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn the_index_lists_only_the_users_spaces(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mine = Space::factory().create().await?;
    Space::factory().create().await?;
    mine.members().attach(&user).await?;

    app.get("/spaces")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Spaces/Index")
        .has_count("spaces", 1)
        .equals("spaces.0.slug", mine.slug.as_str());

    Ok(())
}

#[laravel::test]
async fn members_enter_at_the_spawn_point(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = create!(Space::factory() { spawn_x: 3, spawn_y: 7 }).await?;
    space.members().attach(&user).await?;

    app.get(format!("/spaces/{}", space.slug))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Spaces/Show")
        .equals("map_url", "/maps/escritorio.json")
        .equals("me.id", user.id)
        .equals("me.x", 3)
        .equals("me.y", 7)
        .equals("me.facing", "down");

    Ok(())
}

#[laravel::test]
async fn members_return_to_their_saved_position(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;
    space.members().attach(&user).await?;
    create!(Position {
        space: &space,
        user: &user,
        x: 12,
        y: 4,
        facing: Facing::Left
    })
    .await?;

    app.get(format!("/spaces/{}", space.slug))
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("me.x", 12)
        .equals("me.y", 4)
        .equals("me.facing", "left")
        .has_count("positions", 1);

    Ok(())
}

#[laravel::test]
async fn non_members_are_forbidden(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;

    app.get(format!("/spaces/{}", space.slug))
        .acting_as(&user)
        .await
        .assert_forbidden();

    Ok(())
}
