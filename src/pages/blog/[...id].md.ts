import type { APIRoute } from 'astro';
import { type CollectionEntry, getCollection } from 'astro:content';
import { validateContentId } from '../../utils/archive-utils';
import { hasContentFiles } from '../../utils/content-files';
import { renderPostMarkdown } from '../../utils/llms-utils';

export async function getStaticPaths() {
    const posts = hasContentFiles('src/content/blog')
        ? await getCollection('blog')
        : [];
    posts.forEach((item) => validateContentId(item.id));
    return posts.map((post) => ({
        params: { id: post.id },
        props: { post }
    }));
}

export const GET: APIRoute = ({ props, site }) => {
    const { post } = props as { post: CollectionEntry<'blog'> };
    return new Response(renderPostMarkdown(post, site), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
    });
};
