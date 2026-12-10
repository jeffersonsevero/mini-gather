use laravel::auth::policy;
use laravel::model::{BelongsToMany, Faker, IntoCreate, create, factory, join_row, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::User;

#[model]
pub struct Space {
    pub id: u64,
    pub slug: String,
    pub name: String,
    pub map_path: String,
    pub spawn_x: i32,
    pub spawn_y: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub members: BelongsToMany<User, SpaceMember>,
}

impl Space {
    pub async fn has_member(&self, user: &User) -> laravel::Result<bool> {
        self.members().query().filter(User::id.eq(user.id)).exists().await
    }

    pub async fn role_of(&self, user: &User) -> laravel::Result<Option<SpaceRole>> {
        let member = self.members().joined().find(user.id).await?;

        Ok(member.map(|member| member.join.role))
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum SpaceRole {
    Owner,
    Member,
}

#[join_row(table = "space_members")]
pub struct SpaceMember {
    #[default]
    pub role: SpaceRole,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

pub struct SpacePolicy;

#[policy]
impl SpacePolicy {
    pub async fn view(user: &User, space: &Space) -> laravel::Result<bool> {
        space.has_member(user).await
    }

    pub async fn manage(user: &User, space: &Space) -> laravel::Result<bool> {
        Ok(space.role_of(user).await? == Some(SpaceRole::Owner))
    }
}

#[factory(Space)]
pub struct SpaceFactory;

impl SpaceFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Space> {
        create!(Space {
            slug: fake.unique().slug(),
            name: fake.company(),
            map_path: "maps/escritorio.json",
            spawn_x: 5,
            spawn_y: 5,
        })
    }
}
