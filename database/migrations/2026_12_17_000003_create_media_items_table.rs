use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("media_items", |table| {
            table.id();
            table.foreign_id("album_id").constrained().cascade_on_delete();
            table.string("type").index();
            table.string("original_filename");
            table.text("caption").nullable();
            table.timestamp("taken_at").nullable().index();
            table.string("original_path");
            table.string("display_path").nullable();
            table.string("thumbnail_path").nullable();
            table.string("mime_type").nullable();
            table.integer("width").nullable();
            table.integer("height").nullable();
            table.integer("duration_sec").nullable();
            table.big_integer("file_size").default(0);
            table.string("processing_status").default("pending").index();
            table.text("processing_error").nullable();
            table.timestamps();

            table.index(["album_id", "processing_status"]);
        })
        .await
}
