import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import siteConfig from './src/data/site-config';

/**
 * Mark the first Markdown image as eager + high fetchpriority so above-the-fold
 * hero images start fetching immediately while subsequent images stay lazy.
 */
function rehypeEagerFirstImage() {
    return (tree) => {
        let found = false;
        const visit = (node) => {
            if (found || !node || typeof node !== 'object') return;
            if (node.type === 'element' && node.tagName === 'img') {
                node.properties = {
                    ...(node.properties ?? {}),
                    loading: 'eager',
                    fetchpriority: 'high'
                };
                found = true;
                return;
            }
            if (Array.isArray(node.children)) {
                for (const child of node.children) {
                    visit(child);
                    if (found) return;
                }
            }
        };
        visit(tree);
    };
}

// https://astro.build/config
export default defineConfig({
    site: siteConfig.website,
    markdown: {
        rehypePlugins: [rehypeEagerFirstImage]
    },
    vite: {
        plugins: [tailwindcss()]
    },
    integrations: [mdx(), sitemap()]
});
