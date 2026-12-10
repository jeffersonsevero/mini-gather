use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("space_members", |table| {
            table.foreign_id("space_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.enumeration("role", ["owner", "member"]).default("member");
            table.timestamps();

            table.primary(["space_id", "user_id"]);
        })
        .await
}
