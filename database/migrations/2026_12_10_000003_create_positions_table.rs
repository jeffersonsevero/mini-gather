use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("positions", |table| {
            table.id();
            table.foreign_id("space_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.integer("x");
            table.integer("y");
            table.enumeration("facing", ["up", "down", "left", "right"]);
            table.timestamps();

            table.unique(["space_id", "user_id"]);
        })
        .await
}
