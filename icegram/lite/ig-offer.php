<?php
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}
global $icegram;

$icegram_plan = $icegram->get_plan();
 
// BFCM 2026 Campaign
if ( ( get_option( 'ig_offer_bfcm_2026_icegram' ) !== 'yes' ) && Icegram::is_offer_period( 'bfcm') && ! $icegram->is_max() ) { 
    
    $icegram_img_url = $this->plugin_url .'/assets/images/bfcm-engage-max-banner.png';    
     
    // elseif( 'plus' === $icegram_plan || 'pro' === $icegram_plan ){
    //     $icegram_img_url = $this->plugin_url .'/assets/images/bfcm2021_pro.png';
    // }

    $icegram_dismiss_url = add_query_arg( 
        array(
            'ig_dismiss_admin_notice' => '1',
            'ig_option_name' => 'ig_offer_bfcm_2026',
            'ig_nonce' => wp_create_nonce( 'ig_dismiss_notice' )
        )
    );

    ?>
    <style type="text/css">
        .ig_sale_offer {
            width: 65%;
            margin: 0 auto;
            text-align: center;
            padding-top: 1.2em;
        }
        .ig_sale_offer img{
            width: 100%;
        }
    </style>
    <div class="ig_sale_offer">
        <a target="_blank" href="<?php echo esc_url( $icegram_dismiss_url ); ?>"><img src="<?php echo esc_url( $icegram_img_url ); ?>"/></a>
    </div>
<?php } ?>
