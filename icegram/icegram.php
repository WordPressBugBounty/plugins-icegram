<?php
/*
 * Plugin Name: Icegram Engage – Popups, Optins, CTAs & Lead Generation
 * Plugin URI: https://www.icegram.com/
 * Description: Create high-converting popups, email optins, and CTAs in minutes. Capture leads, grow your email list, and convert visitors into customers—without coding.
 * Version: 3.1.53
 * Tested up to: 7.1
 * Requires PHP: 7.1
 * Author: icegram
 * Author URI: https://www.icegram.com/
 * Copyright (c) 2014-23 Icegram
 * License: GPLv3
 * License URI: http://www.gnu.org/licenses/gpl-3.0.html
 *
 * Text Domain: icegram
 * Domain Path: /languages/
*/

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'ICEGRAM_FEEDBACK_TRACKER_VERSION' ) ) {
	define( 'ICEGRAM_FEEDBACK_TRACKER_VERSION', '1.2.9' );
}

if ( ! defined( 'ICEGRAM_USAGE_TRACKER_VERSION' ) ) {
	define( 'ICEGRAM_USAGE_TRACKER_VERSION', '1.0.2' );
}

/* ***************************** Initial Compatibility Work (Start) ******************* */

/* =========== Do not edit this code unless you know what you are doing ========= */

/*
 * Note: We are not using ICEGRAM_PLUGIN_DIR constant at this moment because there are chances
 * It might be defined from older version of IG
 */
require plugin_dir_path( __FILE__ ) . 'lite/classes/feedback/class-ig-tracker.php';

global $icegram_tracker;

$icegram_tracker = 'IG_Tracker_V_' . str_replace( '.', '_', ICEGRAM_FEEDBACK_TRACKER_VERSION );

if ( ! function_exists( 'icegram_show_upgrade_pro_notice' ) ) {
	/**
	 * Show IG Premium Upgrade Notice
	 *
	 * @since 1.11.0
	 */    
	function icegram_show_upgrade_pro_notice() {
		$url = admin_url( 'plugins.php?plugin_status=upgrade' );
		?>
		<div class="notice notice-error">
			<p>
			<?php 
			/* translators: %s: Link to Icegram Engage upgrade */
			echo wp_kses_post( sprintf( __( 'You are using older version of <strong>Icegram Engage</strong> plugin. It won\'t work because it needs plugin to be updated. Please update %s plugin.', 'icegram' ),
					'<a href="' . esc_url( $url ) . '" target="_blank">' . __( 'Icegram Engage', 'icegram' ) . '</a>' ) );
			?>
					</p>
		</div>
		<?php
	}
}

if ( ! function_exists( 'deactivate_plugins' ) ) {
	require_once ABSPATH . 'wp-admin/includes/plugin.php';
}

$icegram_plan = 'lite';
if ( 'icegram-engage.php' === basename( __FILE__ ) ) {
	$icegram_plan = 'premium';
} 

$icegram_current_active_plugins = $icegram_tracker::get_active_plugins();

if ( 'premium' === $icegram_plan ) {
	if ( in_array( 'icegram/icegram.php', $icegram_current_active_plugins, true ) ) {
		deactivate_plugins( 'icegram/icegram.php', true );
	}
} else {
	/**
	 * Steps:
	 * - Check Whether Icegram Engage Installed
	 * - If It's installed & It's < 2.0.0 => Show Upgrade Notice
	 * - If It's installed & It's >= 2.0.0 => return
	 */

	//- If It's installed & It's < 2.0.0 => Show Upgrade Notice	
	$icegram_all_plugins = $icegram_tracker::get_plugins( 'all', true );
	
	$icegram_prem_plugin         = 'icegram-engage/icegram-engage.php';
	
	$icegram_prem_plugin_version = ! empty( $icegram_all_plugins[ $icegram_prem_plugin ] ) ? $icegram_all_plugins[ $icegram_prem_plugin ]['version'] : '';

	if ( ! empty( $icegram_prem_plugin_version ) ) {

		// Is Premium active?
		$icegram_is_premium_active = $icegram_all_plugins[ $icegram_prem_plugin ]['is_active'];

		// Free >= 2.0.0 && Premium < 2.0.0
		if ( version_compare( $icegram_prem_plugin_version, '2.0.0', '<' ) ) {

			// Show Upgrade Notice if It's Admin Screen.
			if ( is_admin() ) {
				add_action( 'admin_head', 'icegram_show_upgrade_pro_notice', PHP_INT_MAX );
			}

		} elseif ( $icegram_is_premium_active && version_compare( $icegram_prem_plugin_version, '2.0.0', '>=' ) ) {
			return;
		}
	}
}

/* ***************************** Initial Compatibility Work (End) ******************* */

if ( ! defined( 'ICEGRAM_PLUGIN_DIR' ) ) {
	define( 'ICEGRAM_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
}

if ( ! defined( 'ICEGRAM_PLUGIN_URL' ) ) {
	define( 'ICEGRAM_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
}

if ( ! defined( 'ICEGRAM_PLUGIN_FILE' ) ) {
	define( 'ICEGRAM_PLUGIN_FILE', __FILE__ );
}

if ( ! defined( 'ICEGRAM_PLUGIN_VERSION' ) ) {
  	define( 'ICEGRAM_PLUGIN_VERSION', '3.1.53' );
}

if ( ! defined( 'ICEGRAM_PRODUCT_ID' ) ) {
	define( 'ICEGRAM_PRODUCT_ID', 1000 );
}

require plugin_dir_path( __FILE__ ) . 'lite/class-icegram.php';
require plugin_dir_path( __FILE__ ) . 'lite/class-icegram-loader.php';


if ( ! function_exists( 'icegram_activate' ) ) {
	/**
	 * The code that runs during plugin activation.
	 * 
	 * @param bool $network_wide Is plugin being activated on a network.
	 */	
	function icegram_activate( $network_wide ) {

		global $wpdb;
		require_once plugin_dir_path( __FILE__ ) . 'lite/classes/class-icegram-activator.php';

		if ( is_multisite() && $network_wide ) {
			
			// Get all active blogs in the network and activate plugin on each one
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$blog_ids = $wpdb->get_col( $wpdb->prepare( "SELECT blog_id FROM $wpdb->blogs WHERE deleted = %d", 0 ) );
			foreach ( $blog_ids as $blog_id ) {
				icegram_activate_on_blog( $blog_id );
			}
		} else {
			Icegram_Activator::activate();
		}
	}
}

if ( ! function_exists( 'icegram_deactivate' ) ) {
	/**
	 * The code that runs during plugin deactivation.
	 * 
	 * @param bool $network_wide Is plugin being activated on a network.
	 * 
	 */	
	function icegram_deactivate( $network_wide ) {

		require_once plugin_dir_path( __FILE__ ) . 'lite/classes/class-icegram-deactivator.php';

		if ( is_multisite() && $network_wide ) {
			
			global $wpdb;
			
			// Get all active blogs in the network.
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$blog_ids = $wpdb->get_col( $wpdb->prepare( "SELECT blog_id FROM $wpdb->blogs WHERE deleted = %d", 0 ) );
			foreach ( $blog_ids as $blog_id ) {
				// Run deactivation code on each one
				icegram_trigger_deactivation_in_multisite( $blog_id );
			}
		} else {
			Icegram_Deactivator::deactivate();
		}
	}
}

if ( ! function_exists( 'icegram_activate_on_blog' ) ) {

	/**
	 * Function to trigger Icegram's activation code for individual site/blog in a network.
	 * 
	 * @param  int $blog_id Blog ID of newly created site/blog.
	 * 
	 * @since  1.11.0
	 */ 
	function icegram_activate_on_blog( $blog_id ) {
		switch_to_blog( $blog_id );
		Icegram_Activator::activate();
		restore_current_blog();
	}
}

if ( ! function_exists( 'icegram_trigger_deactivation_in_multisite' ) ) {

	/**
	 * Function to trigger Icegram deactivation code for individual site in a network.
	 * 
	 * @param  int $blog_id Blog ID of newly created site/blog.
	 * 
	 * @since  1.11.0
	 */
	function icegram_trigger_deactivation_in_multisite( $blog_id ) {
		switch_to_blog( $blog_id );
		Icegram_Deactivator::deactivate();
		restore_current_blog();
	}
}

register_activation_hook( __FILE__, 'icegram_activate' );
register_deactivation_hook( __FILE__, 'icegram_deactivate' );

add_action( 'init', 'icegram_load_translations' );
if ( ! function_exists( 'icegram_load_translations' ) ) {
	function icegram_load_translations() {
		load_plugin_textdomain( 'icegram', false, dirname( plugin_basename( ICEGRAM_PLUGIN_FILE ) ) . '/languages/' );
	}
}

add_action( 'plugins_loaded', 'icegram_initialize' );
if ( ! function_exists( 'icegram_initialize' ) ) {
    function icegram_initialize() {
        /* @var Icegram Object */
        global $icegram;
        $icegram = new Icegram();
        do_action( 'icegram_loaded' );
    }
}

add_filter( 'icegram-engage_is_page_for_notifications', 'icegram_show_notification');

if ( ! function_exists( 'icegram_show_notification' ) ) {
	
	function icegram_show_notification(){

		$screen = get_current_screen();
		
		if( empty( $screen ) ){
			return false;
		}
		
		if ( in_array( $screen->id, array( 'ig_campaign', 'ig_message', 'edit-ig_campaign', 'edit-ig_message', 'ig_campaign_page_icegram-reports', 'ig_campaign_page_icegram-support', 'ig_campaign_page_icegram-settings', 'ig_campaign_page_icegram-upgrade' ) ) ){
			return true;		
		} 
		return false;
		
	}
}

if ( ! function_exists( 'Icegram_Instance' ) ) {
	
	/**
	 * Icegram instance
	 *
	 * @param string $plugin_path Plugin path from which files to load.
	 * 
	 * @return Icegram
	 *
	 * @since 1.11.0
	 */	
	function Icegram_Instance( $plugin_path = '' ) {
		$icegram_loader = Icegram_Loader::instance();
		// Load files if plugin path given.
		if ( ! empty( $plugin_path ) ) {
			$icegram_loader->load_dependencies( $plugin_path );
		}
		return $icegram_loader;
	}
}


$icegram_current_plugin_path = plugin_dir_path( __FILE__ );

/** 
 * We need to pass the plugin path explicitly using $current_plugin_path variable. 
 * We are not using ICEGRAM_PLUGIN_DIR constant here, since using ICEGRAM_PLUGIN_DIR constant causes premium version files not getting loaded when lite version is active and user is activating premium versions.
 * In that case, value of ICEGRAM_PLUGIN_DIR constant is the path of Icegram lite plugin(since it is loaded first before premium version) which does not have premium version's file thus these files are not loaded.
 */
Icegram_Instance( $icegram_current_plugin_path );