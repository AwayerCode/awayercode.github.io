import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import siteConfig from '../data/site-config';
import { hasContentFiles } from '../utils/content-files';
import { sortItemsByDateDesc } from '../utils/data-utils';
import { formatIsoDate, resolveSiteOrigin } from '../utils/llms-utils';

export const GET: APIRoute = async ({ site }) => {
    const origin = resolveSiteOrigin(site);
    const posts = hasContentFiles('src/content/blog')
        ? (await getCollection('blog')).sort(sortItemsByDateDesc)
        : [];
    const projects = hasContentFiles('src/content/projects')
        ? (await getCollection('projects')).sort(sortItemsByDateDesc)
        : [];

    const lines: string[] = [
        `# ${siteConfig.title}`,
        '',
        `> ${siteConfig.subtitle ?? siteConfig.description}`,
        '',
        `${siteConfig.description} 每篇文章均提供无噪音纯 Markdown 镜像（.md），可直接供 Agent 读取。`,
        '',
        '## Articles',
        ''
    ];

    if (posts.length === 0) {
        lines.push('- No published articles yet.');
    } else {
        for (const post of posts) {
            const mdUrl = `${origin}/blog/${post.id}.md`;
            const htmlUrl = `${origin}/blog/${post.id}/`;
            const date = formatIsoDate(post.data.publishDate);
            const summary = post.data.excerpt?.trim() ? `: ${post.data.excerpt.trim()}` : '';
            lines.push(`- [${post.data.title}](${mdUrl}) (${date})${summary} | [HTML](${htmlUrl})`);
        }
    }

    if (projects.length > 0) {
        lines.push('', '## Projects', '');
        for (const project of projects) {
            const url = `${origin}/projects/${project.id}/`;
            const date = formatIsoDate(project.data.publishDate);
            const summary = project.data.description?.trim() ? `: ${project.data.description.trim()}` : '';
            lines.push(`- [${project.data.title}](${url}) (${date})${summary}`);
        }
    }

    lines.push(
        '',
        '## Machine-Readable Endpoints',
        '',
        `- [Full Markdown Corpus](${origin}/llms-full.txt): All published blog posts concatenated in clean Markdown`,
        `- [RSS Feed](${origin}/rss.xml): RSS syndication feed`,
        `- [Sitemap](${origin}/sitemap-index.xml): XML sitemap index`,
        ''
    );

    return new Response(lines.join('\n'), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
};
