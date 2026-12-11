use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions::space_members;
use crate::models::{Space, SpacePolicy, SpaceRole, User};

#[laravel::input]
#[validate(authenticated)]
pub struct NewMember {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
}

pub async fn index(Authenticated(user): Authenticated<User>, space: Space) -> laravel::Result<Page> {
    user.authorize(SpacePolicy::manage, &space).await?;

    let members = space
        .members()
        .joined()
        .query(|members| members.order_by(User::name))
        .get()
        .await?;

    Ok(inertia::render(
        "Spaces/Members",
        props! { space, members, me => user.id },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    space: Space,
    Valid(input): Valid<NewMember>,
) -> laravel::Result<Redirect> {
    user.authorize(SpacePolicy::manage, &space).await?;

    let added = space_members::add(&space, &input.name, &input.email, SpaceRole::Member).await?;

    if let Some(password) = added.temporary_password {
        inertia::flash(
            "created",
            serde_json::json!({ "email": added.user.email, "password": password }),
        )?;
    }

    Ok(Redirect::back())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    space: Space,
    member: User,
) -> laravel::Result<Redirect> {
    user.authorize(SpacePolicy::manage, &space).await?;

    if member.id == user.id {
        invalid!(member => "Você não pode remover a si mesmo.");
    }

    space.members().detach(&member).await?;

    Ok(Redirect::back())
}
