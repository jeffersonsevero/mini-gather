use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("spaces", |table| {
            table.id();
            table.string("slug").unique();
            table.string("name");
            table.string("map_path");
            table.integer("spawn_x");
            table.integer("spawn_y");
            table.timestamps();
        })
        .await
}
