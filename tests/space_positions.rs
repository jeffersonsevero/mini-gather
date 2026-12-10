use app::models::{Facing, Position, Space, User};
use laravel::testing::prelude::*;

#[laravel::test]
async fn members_save_their_position(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;
    space.members().attach(&user).await?;
    let url = format!("/spaces/{}/position", space.id);

    app.put(&url)
        .acting_as(&user)
        .json(json!({ "x": 2, "y": 3, "facing": "up" }))
        .await
        .assert_no_content();

    app.put(&url)
        .acting_as(&user)
        .json(json!({ "x": 9, "y": 8, "facing": "right" }))
        .await
        .assert_no_content();

    let positions = Position::query().filter(Position::space_id.eq(space.id)).get().await?;

    assert_eq!(positions.len(), 1);
    assert_eq!((positions[0].x, positions[0].y), (9, 8));
    assert_eq!(positions[0].facing, Facing::Right);

    Ok(())
}

#[laravel::test]
async fn an_invalid_facing_is_rejected(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;
    space.members().attach(&user).await?;

    app.put(format!("/spaces/{}/position", space.id))
        .acting_as(&user)
        .json(json!({ "x": 2, "y": 3, "facing": "sideways" }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn non_members_cannot_save_a_position(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;

    app.put(format!("/spaces/{}/position", space.id))
        .acting_as(&user)
        .json(json!({ "x": 2, "y": 3, "facing": "up" }))
        .await
        .assert_forbidden();

    app.assert_database_count("positions", 0).await;

    Ok(())
}
