import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import siteConfig from '../data/site-config';
import { hasContentFiles } from '../utils/content-files';
import { sortItemsByDateDesc } from '../utils/data-utils';
import { renderPostMarkdown, resolveSiteOrigin } from '../utils/llms-utils';

export const GET: APIRoute = async ({ site }) => {
    const origin = resolveSiteOrigin(site);
    const posts = hasContentFiles('src/content/blog')
        ? (await getCollection('blog')).sort(sortItemsByDateDesc)
        : [];

    const header = [
        `# ${siteConfig.title} — Full Markdown Corpus`,
        '',
        `> ${siteConfig.subtitle ?? siteConfig.description}`,
        '',
        `Index: ${origin}/llms.txt`,
        `Site: ${origin}/`
    ].join('\n');

    const body = posts.length > 0
        ? posts.map((post) => renderPostMarkdown(post, origin).trimEnd()).join('\n\n---\n\n')
        : 'No published articles yet.';

    return new Response(`${header}\n\n---\n\n${body}\n`, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
};
