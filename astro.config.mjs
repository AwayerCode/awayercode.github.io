import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import siteConfig from './src/data/site-config';

const LINEART_FILENAME_RE = /^(?:cover|.*-(?:sketch|diagram))\.[a-z0-9]+$/i;

/**
 * Enhance Markdown images without extra dependencies:
 * 1. Mark the first image as eager + high fetchpriority for fast LCP.
 * 2. Tag lineart illustrations (cover.*, *-sketch.*, *-diagram.*) with data-lineart="true"
 *    so dark mode can invert them cleanly without touching photos.
 */
function rehypeArticleImages() {
    return (tree) => {
        let sawFirst = false;
        const visit = (node) => {
            if (!node || typeof node !== 'object') return;
            if (node.type === 'element' && node.tagName === 'img') {
                const props = { ...(node.properties ?? {}) };
                if (!sawFirst) {
                    props.loading = 'eager';
                    props.fetchpriority = 'high';
                    sawFirst = true;
                }
                if (typeof props.src === 'string') {
                    const cleanSrc = props.src.split(/[?#]/)[0];
                    const basename = cleanSrc.slice(cleanSrc.lastIndexOf('/') + 1);
                    if (LINEART_FILENAME_RE.test(basename)) {
                        props['data-lineart'] = 'true';
                    }
                }
                node.properties = props;
            }
            if (Array.isArray(node.children)) {
                for (const child of node.children) {
                    visit(child);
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
        rehypePlugins: [rehypeArticleImages]
    },
    vite: {
        plugins: [tailwindcss()]
    },
    integrations: [mdx(), sitemap()]
});
