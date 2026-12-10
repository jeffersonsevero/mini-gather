use app::models::User;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn users_change_their_password(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { password: "temporary-pass" }).await?;

    app.put("/settings/password")
        .acting_as(&user)
        .form([
            ("current_password", "temporary-pass"),
            ("password", "a-new-strong-password"),
            ("password_confirmation", "a-new-strong-password"),
        ])
        .await
        .assert_redirect();

    app.post("/logout").acting_as(&user).await;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "a-new-strong-password")])
        .await
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn the_current_password_is_required(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { password: "temporary-pass" }).await?;

    app.put("/settings/password")
        .acting_as(&user)
        .form([
            ("current_password", "wrong"),
            ("password", "a-new-strong-password"),
            ("password_confirmation", "a-new-strong-password"),
        ])
        .await
        .assert_invalid(&["current_password"]);

    Ok(())
}
