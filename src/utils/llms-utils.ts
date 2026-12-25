import { type CollectionEntry } from 'astro:content';
import siteConfig from '../data/site-config';

const LEADING_LOCAL_COVER_RE = /^(?:[ \t]*!\[[^\]]*\]\((?:\.\.\/)+assets\/[^)]+\)[ \t]*(?:\n|$))+/;

export function formatIsoDate(date: Date): string {
    return new Date(date).toISOString().slice(0, 10);
}

export function resolveSiteOrigin(site?: URL | string): string {
    const raw = site ? site.toString() : siteConfig.website;
    return raw.replace(/\/+$/, '');
}

export function cleanMarkdownBody(body: string | undefined): string {
    if (!body) return '';
    const normalized = body.replace(/\r\n/g, '\n').trim();
    return normalized.replace(LEADING_LOCAL_COVER_RE, '').trim();
}

export function renderPostMarkdown(post: CollectionEntry<'blog'>, site?: URL | string): string {
    const origin = resolveSiteOrigin(site);
    const { title, publishDate, updatedDate, tags = [] } = post.data;
    const htmlUrl = `${origin}/blog/${post.id}/`;
    const mdUrl = `${origin}/blog/${post.id}.md`;
    const meta = [
        `- Date: ${formatIsoDate(publishDate)}`,
        ...(updatedDate ? [`- Updated: ${formatIsoDate(updatedDate)}`] : []),
        ...(tags.length > 0 ? [`- Tags: ${tags.join(', ')}`] : []),
        `- URL: ${htmlUrl}`,
        `- Markdown: ${mdUrl}`
    ];
    const body = cleanMarkdownBody(post.body);
    return [`# ${title}`, '', ...meta, '', body].join('\n').trimEnd() + '\n';
}
