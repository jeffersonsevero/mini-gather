use app::models::{Space, SpaceMember, SpaceRole, User};
use laravel::model::{create, joined};
use laravel::testing::prelude::*;

async fn space_owned_by(owner: &User) -> laravel::Result<Space> {
    let space = Space::factory().create().await?;
    space
        .members()
        .attach((owner, joined!(SpaceMember { role: SpaceRole::Owner })))
        .await?;

    Ok(space)
}

#[laravel::test]
async fn owners_see_the_member_list(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;

    app.get(format!("/spaces/{}/members", space.id))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Spaces/Members")
        .has_count("members", 1)
        .equals("members.0.join.role", "owner");

    Ok(())
}

#[laravel::test]
async fn plain_members_cannot_manage(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;
    space.members().attach(&member).await?;

    app.get(format!("/spaces/{}/members", space.id))
        .acting_as(&member)
        .await
        .assert_forbidden();

    app.post(format!("/spaces/{}/members", space.id))
        .acting_as(&member)
        .form([("name", "Eve"), ("email", "eve@example.com")])
        .await
        .assert_forbidden();

    app.assert_database_missing("users", json!({ "email": "eve@example.com" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn adding_a_new_email_creates_an_account(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;

    app.post(format!("/spaces/{}/members", space.id))
        .acting_as(&owner)
        .form([("name", "Carla"), ("email", "Carla@Example.com")])
        .await
        .assert_redirect();

    let carla = User::first_where(User::email.eq("carla@example.com")).await?.unwrap();
    assert_eq!(carla.name, "Carla");
    assert_eq!(space.role_of(&carla).await?, Some(SpaceRole::Member));

    Ok(())
}

#[laravel::test]
async fn adding_an_existing_email_reuses_the_account(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;
    let dora = create!(User::factory() { name: "Dora", email: "dora@example.com" }).await?;

    app.post(format!("/spaces/{}/members", space.id))
        .acting_as(&owner)
        .form([("name", "Another name"), ("email", "dora@example.com")])
        .await
        .assert_redirect();

    app.assert_database_count("users", 2).await;
    assert!(space.has_member(&dora).await?);
    assert_eq!(User::find_or_fail(dora.id).await?.name, "Dora");

    Ok(())
}

#[laravel::test]
async fn an_invalid_email_is_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;

    app.post(format!("/spaces/{}/members", space.id))
        .acting_as(&owner)
        .form([("name", "X"), ("email", "not-an-email")])
        .await
        .assert_invalid(&["email"]);

    Ok(())
}

#[laravel::test]
async fn owners_remove_members_but_not_themselves(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;
    space.members().attach(&member).await?;

    app.delete(format!("/spaces/{}/members/{}", space.id, member.id))
        .acting_as(&owner)
        .await
        .assert_redirect();
    assert!(!space.has_member(&member).await?);

    app.delete(format!("/spaces/{}/members/{}", space.id, owner.id))
        .acting_as(&owner)
        .await
        .assert_invalid(&["member"]);
    assert!(space.has_member(&owner).await?);

    Ok(())
}

#[laravel::test]
async fn the_space_page_tells_owners_they_can_manage(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let space = space_owned_by(&owner).await?;
    space.members().attach(&member).await?;

    app.get(format!("/spaces/{}", space.slug))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("can_manage", true);

    app.get(format!("/spaces/{}", space.slug))
        .acting_as(&member)
        .await
        .assert_inertia()
        .equals("can_manage", false);

    Ok(())
}
