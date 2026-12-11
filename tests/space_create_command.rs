use app::models::{Space, SpaceRole, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn it_creates_a_space_with_a_new_owner(app: Application) -> laravel::Result<()> {
    app.command_args([
        "space:create",
        "sede",
        "Sede",
        "Owner@Example.com",
        "--owner-name",
        "Olga",
    ])
    .await
    .assert_successful()
    .assert_output_contains("Temporary password:");

    let space = Space::first_where(Space::slug.eq("sede")).await?.unwrap();
    let owner = User::first_where(User::email.eq("owner@example.com")).await?.unwrap();

    assert_eq!(space.name, "Sede");
    assert_eq!(owner.name, "Olga");
    assert_eq!(space.role_of(&owner).await?, Some(SpaceRole::Owner));

    Ok(())
}

#[laravel::test]
async fn it_reuses_an_existing_owner(app: Application) -> laravel::Result<()> {
    let owner = create!(User::factory() { email: "boss@example.com" }).await?;

    app.command("space:create filial Filial boss@example.com")
        .await
        .assert_successful()
        .assert_output_missing("Temporary password:");

    let space = Space::first_where(Space::slug.eq("filial")).await?.unwrap();
    assert_eq!(space.role_of(&owner).await?, Some(SpaceRole::Owner));

    Ok(())
}
