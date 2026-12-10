use app::models::{Space, User};
use laravel::testing::prelude::*;

fn with_reverb() -> Application {
    app::testing::configure()
        .with_envs([
            ("BROADCAST_CONNECTION", "reverb"),
            ("REVERB_APP_ID", "test-app"),
            ("REVERB_APP_KEY", "test-key"),
            ("REVERB_APP_SECRET", "test-secret"),
        ])
        .create()
}

#[laravel::test(app = with_reverb)]
async fn members_join_the_presence_channel(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;
    space.members().attach(&user).await?;
    let channel = format!("presence-space.{}", space.id);

    let response = app
        .post("/broadcasting/auth")
        .acting_as(&user)
        .form([("socket_id", "1234.5678"), ("channel_name", channel.as_str())])
        .await;

    response.assert_ok();

    let body: serde_json::Value = serde_json::from_str(&response.text())?;
    let member: serde_json::Value = serde_json::from_str(body["channel_data"].as_str().unwrap())?;
    assert_eq!(member["user_id"], user.id.to_string());
    assert_eq!(member["user_info"]["name"], user.name.as_str());
    assert_eq!(member["user_info"]["sprite"], user.avatar_sprite.as_str());

    Ok(())
}

#[laravel::test(app = with_reverb)]
async fn non_members_cannot_join_the_presence_channel(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let space = Space::factory().create().await?;
    let channel = format!("presence-space.{}", space.id);

    app.post("/broadcasting/auth")
        .acting_as(&user)
        .form([("socket_id", "1234.5678"), ("channel_name", channel.as_str())])
        .await
        .assert_forbidden();

    Ok(())
}
