<?php

if ( ! defined( 'ABSPATH' ) ) exit; // Exit if accessed directly

/*
Remove leftover data of the old template gallery.
The old gallery cached the full remote gallery JSON in options that were
autoloaded on every request. The current gallery fetches its data in the
browser, and nothing reads these options any more.
Note: 'ig_imported_gallery_items' is still in use and must not be removed.
*/
delete_option( 'ig_last_gallery_items' );
delete_option( 'ig_cat_list' );
delete_option( 'requested_gallery_item_with_ajax' );
delete_transient( 'ig_last_gallery_item_update' );

update_option( 'icegram_db_version', '1.3' );
