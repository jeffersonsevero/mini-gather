use app::models::{Space, User};
use laravel::testing::prelude::*;
use livekit_api::access_token::TokenVerifier;

#[laravel::test]
async fn members_get_a_token_for_the_space_room(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;
    space.members().attach(&user).await?;

    let response = app
        .post(format!("/spaces/{}/media-token", space.id))
        .acting_as(&user)
        .json(json!({}))
        .await;

    response.assert_ok();

    let body: serde_json::Value = serde_json::from_str(&response.text())?;
    assert_eq!(body["url"], "ws://livekit.test");

    let claims = TokenVerifier::with_api_key("test-key", "test-secret-that-is-at-least-32-chars")
        .verify(body["token"].as_str().unwrap())?;

    assert_eq!(claims.sub, user.id.to_string());
    assert_eq!(claims.name, user.name);
    assert!(claims.video.room_join);
    assert_eq!(claims.video.room, format!("space-{}", space.id));
    assert_eq!(claims.video.can_publish, Some(true));
    assert_eq!(claims.video.can_publish_data, Some(false));

    Ok(())
}

#[laravel::test]
async fn non_members_get_no_token(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;

    app.post(format!("/spaces/{}/media-token", space.id))
        .acting_as(&user)
        .json(json!({}))
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn guests_get_no_token(app: Application) -> laravel::Result<()> {
    let space = Space::factory().create().await?;

    app.post(format!("/spaces/{}/media-token", space.id))
        .json(json!({}))
        .await
        .assert_unauthorized();

    Ok(())
}
