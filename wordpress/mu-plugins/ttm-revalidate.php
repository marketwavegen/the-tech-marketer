<?php
/**
 * Plugin Name: TTM frontend refresh
 * Description: Tells the coded frontend (Next.js) to refresh its cache when a post or page is published, updated or trashed.
 * Install: copy to wp-content/mu-plugins/. In wp-config.php define TTM_FRONTEND_URL (e.g. https://thetechmarketer.com)
 * and TTM_REVALIDATE_SECRET (same value as the frontend env REVALIDATE_SECRET). Does nothing until both are set.
 */
if (!defined('ABSPATH')) exit;

function ttm_frontend_refresh($slug) {
	if (!defined('TTM_FRONTEND_URL') || !defined('TTM_REVALIDATE_SECRET') || !TTM_REVALIDATE_SECRET) return;
	wp_remote_post(rtrim(TTM_FRONTEND_URL, '/') . '/api/revalidate/', array(
		'blocking' => false, // never slow down the editor's Save button
		'timeout'  => 3,
		'headers'  => array('Content-Type' => 'application/json', 'x-revalidate-secret' => TTM_REVALIDATE_SECRET),
		'body'     => wp_json_encode(array('slug' => (string) $slug)),
	));
}

// Publish, update of a published item, unpublish and trash all pass through here.
add_action('transition_post_status', function ($new, $old, $post) {
	if (!in_array($post->post_type, array('post', 'page'), true)) return;
	if (wp_is_post_revision($post) || wp_is_post_autosave($post)) return;
	if ($new !== 'publish' && $old !== 'publish') return; // drafts never reach the site
	ttm_frontend_refresh($post->post_name);
}, 10, 3);
