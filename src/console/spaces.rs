use laravel::console::{Console, command};
use laravel::model::create;

use crate::actions::space_members;
use crate::models::{Space, SpaceRole};

/// Create a space and its owner, printing the owner's temporary password if the account is new.
#[command("space:create")]
pub async fn create_space(
    /// The URL slug, such as `escritorio`.
    slug: String,
    /// The display name.
    name: String,
    /// The owner's email address.
    owner_email: String,
    /// The owner's name, used only when the account is new.
    #[arg(long)]
    owner_name: Option<String>,
    console: &mut Console,
) -> laravel::Result<()> {
    let owner_email = owner_email.to_lowercase();
    let owner_name = owner_name.unwrap_or_else(|| owner_email.split('@').next().unwrap_or_default().to_string());

    let space = create!(Space {
        slug: &slug,
        name: &name,
        map_path: "maps/escritorio.json",
        spawn_x: 5,
        spawn_y: 5,
    })
    .await?;

    let added = space_members::add(&space, &owner_name, &owner_email, SpaceRole::Owner).await?;

    console.success(format!("Space `{slug}` created with owner {owner_email}."));

    if let Some(password) = added.temporary_password {
        console.line(format!("Temporary password: {password}"));
    }

    Ok(())
}
