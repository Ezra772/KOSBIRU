use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("albums", |table| {
            table.id();
            table.string("title");
            table.string("slug").unique();
            table.text("description").nullable();
            table.big_integer("cover_media_id").nullable().index();
            table.date("event_date").nullable().index();
            table.timestamps();
        })
        .await
}
