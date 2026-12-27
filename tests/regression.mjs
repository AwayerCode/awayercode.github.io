import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const temp = mkdtempSync(join(tmpdir(), 'blog-regression-'));
const read = (path) => readFileSync(join(temp, 'dist', path), 'utf8');
const build = (success = true) => {
    const run = spawnSync(process.execPath, ['node_modules/astro/astro.js', 'build'], {
        cwd: temp, encoding: 'utf8', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }
    });
    const output = run.stdout + run.stderr;
    assert.equal(run.status === 0, success, output);
    return output;
};
const entry = (collection, id, title, tags = []) => {
    const file = join(temp, 'src/content', collection, `${id}.md`);
    mkdirSync(resolve(file, '..'), { recursive: true });
    writeFileSync(file, `---\ntitle: "${title}"\npublishDate: 2026-05-23\ntags: ${JSON.stringify(tags)}\n---\n\nBody of ${title}.\n`);
};
const nav = (html, href) => [...html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag).find((tag) => tag.includes(`href="${href}"`));
try {
    // Copy dependencies too: symlinking Astro across project roots breaks its compiler cache.
    for (const path of ['src', 'public', 'node_modules', 'astro.config.mjs', 'tsconfig.json', 'package.json']) {
        cpSync(join(root, path), join(temp, path), { recursive: true });
    }
    for (const collection of ['blog', 'projects', 'pages']) {
        rmSync(join(temp, 'src/content', collection), { recursive: true, force: true });
        mkdirSync(join(temp, 'src/content', collection));
    }
    writeFileSync(join(temp, 'src/content/pages/about.md'), '---\ntitle: About Me\n---\n');
    build();
    assert.match(read('index.html'), /暂无文章/);
    assert.match(read('projects/index.html'), /暂无项目/);
    assert.match(read('tags/index.html'), /url=\/blog\//);
    assert.match(read('blog/index.html'), /暂无文章/);
    assert.ok(statSync(join(temp, 'dist/llms.txt')).isFile(), 'dist/llms.txt must be a file');
    assert.ok(statSync(join(temp, 'dist/llms-full.txt')).isFile(), 'dist/llms-full.txt must be a file');
    assert.ok(statSync(join(temp, 'dist/robots.txt')).isFile(), 'dist/robots.txt must be a file');
    assert.match(read('robots.txt'), /Sitemap:\s*https:\/\/awayercode\.github\.io\/sitemap-index\.xml/);
    assert.match(read('robots.txt'), /https:\/\/awayercode\.github\.io\/llms\.txt/);
    for (const page of ['index.html', 'blog/index.html', 'projects/index.html', 'about/index.html']) {
        const html = read(page);
        assert.match(html, /lang="zh-CN"/);
        assert.match(html, /<html[^>]*class="dark /);
        assert.match(html, /<link rel="alternate" type="application\/rss\+xml" href="\/rss.xml"/);
        assert.match(html, /<link rel="alternate" type="text\/plain" href="\/llms\.txt" title="LLMs\.txt"/);
        assert.match(html, /<nav class="site-footer-social[^"]*"[^>]*aria-label="社交链接"[\s\S]*?href="https:\/\/x\.com\/awayer2026"[\s\S]*?href="https:\/\/github\.com\/AwayerCode"[\s\S]*?href="\/rss\.xml"/);
        assert.match(html, /site-footer-row[\s\S]*?site-footer-social[\s\S]*?©\s*2026\s*Awayer/);
        assert.doesNotMatch(html, /site-footer-nav/);
        assert.match(html, /id="language-toggle"/);
        assert.match(html, /data-i18n-en="(?:Posts|Projects|Tags)"/);
        assert.doesNotMatch(html, /RULE\.md|src\/content\/|dante-preview|example\.com/);
    }
    for (const collection of ['blog', 'projects']) {
        for (let i = 1; i <= 9; i++) entry(collection, `entry-${i}`, `${collection} item ${i}`);
        entry(collection, '2', `${collection} numeric`);
        entry(collection, 'topic/nested', `${collection} nested`);
    }
    const labels = ['C++', 'C#', '写作', '技术', 'AI 技术', 'AI 产品', '🔥', '~63-2b-2b'];
    labels.forEach((label, i) => entry('blog', `tag-${i}`, `UniqueTag${i}End`, [label]));
    for (let i = 1; i <= 9; i++) entry('blog', `paged-tag-${i}`, `PagedTagPost${i}`, ['PagedTag']);
    build();
    for (const collection of ['blog', 'projects']) {
        assert.match(read(`${collection}/2/index.html`), new RegExp(`Body of ${collection} numeric`));
        assert.match(read(`${collection}/topic/nested/index.html`), new RegExp(`Body of ${collection} nested`));
        const pageTwo = read(`${collection}/page/2/index.html`);
        assert.match(pageTwo, /aria-label="分页"/);
        assert.match(pageTwo, /data-i18n-en="Page 2 of/);
        assert.match(pageTwo, new RegExp(`href="/${collection}/"`));
        if (collection === 'blog') {
            assert.equal([...pageTwo.matchAll(/class="post-row\b/g)].length, 8);
        }
        assert.match(nav(pageTwo, `/${collection}`), /aria-current="location"/);
        assert.match(nav(read(`${collection}/topic/nested/index.html`), `/${collection}`), /aria-current="location"/);
        assert.match(nav(read(`${collection}/index.html`), `/${collection}`), /aria-current="page"/);
    }
    const tocFile = join(temp, 'src/content/blog/toc-fixture.md');
    writeFileSync(tocFile, '---\ntitle: "TOC fixture"\nexcerpt: "FixtureExcerptOnlyForMetaAndLlms"\npublishDate: 2026-05-23T12:00:00Z\n---\n\n## 第一部分\n\nA\n\n### 子节 Detail\n\nB\n\n#### Too deep\n\nC\n');
    build();
    const blogListHtml = read('blog/index.html');
    assert.match(blogListHtml, /class="post-list"/);
    assert.match(blogListHtml, /<a[^>]*href="\/blog\/"[^>]*data-tag-all[^>]*aria-current="page"[^>]*>[\s\S]*?全部/);
    assert.match(blogListHtml, /class="post-row\b[^>]*>[\s\S]*?>\s*TOC fixture\s*<[\s\S]*?>\s*2026-05-23\s*<\/time>/);
    assert.doesNotMatch(blogListHtml, /FixtureExcerptOnlyForMetaAndLlms/, 'Blog list must not render post excerpts');
    assert.doesNotMatch(read('index.html'), /FixtureExcerptOnlyForMetaAndLlms/, 'Homepage post list must not render post excerpts');
    const tocHtml = read('blog/toc-fixture/index.html');
    assert.match(tocHtml, /FixtureExcerptOnlyForMetaAndLlms/, 'Post detail meta description must still keep excerpt');
    assert.match(tocHtml, /data-reading-progress/);
    assert.match(tocHtml, /<nav[^>]*aria-label="[^"]*"/);
    assert.match(tocHtml, /href="#第一部分"[^>]*data-toc-link="第一部分"/);
    assert.match(tocHtml, /<h2 id="第一部分"/);
    assert.match(tocHtml, /href="#子节-detail"/);
    assert.doesNotMatch(tocHtml, /href="#too-deep"/);
    assert.match(tocHtml, /<aside class="post-toc-rail[^"]*"[^>]*>\s*<div class="post-toc[^"]*" data-post-toc/);
    assert.doesNotMatch(tocHtml, /<details|<summary/);
    assert.match(tocHtml, /data-post-meta[\s\S]*?<time[\s\S]*?data-reading-time="1"[\s\S]*?约 1 分钟[\s\S]*?<h1/);
    assert.match(tocHtml, /data-i18n-en="1 min read"/);
    assert.doesNotMatch(tocHtml, /—\s*END\s*—|「END」/);
    assert.doesNotMatch(tocHtml, /class="post-end|class="author-card|class="author-name/);
    assert.doesNotMatch(tocHtml, /latest-posts|最新文章|Latest posts/);
    assert.match(tocHtml, /post-meta-bar[\s\S]*?data-post-meta[\s\S]*?copy-article-button[\s\S]*?<h1/);
    assert.doesNotMatch(tocHtml, /class="[^"]*copy-article-button[^"]*"(?:(?!<\/button>)[\s\S])*?#/);
    assert.match(tocHtml, /<link rel="alternate" type="text\/markdown" href="\/blog\/toc-fixture\.md" title="TOC fixture \(Markdown\)"/);
    assert.match(tocHtml, /<script type="application\/ld\+json">[^<]*"@type":"BlogPosting"[^<]*"headline":"TOC fixture"/);
    assert.ok(statSync(join(temp, 'dist/blog/toc-fixture.md')).isFile(), 'dist/blog/toc-fixture.md must be a real file');
    assert.ok(statSync(join(temp, 'dist/blog/topic/nested.md')).isFile(), 'nested markdown mirror must be a real file');
    const tocMd = read('blog/toc-fixture.md');
    assert.match(tocMd, /^# TOC fixture\n/);
    assert.match(tocMd, /## 第一部分/);
    assert.match(tocMd, /https:\/\/awayercode\.github\.io\/blog\/toc-fixture\//);
    assert.doesNotMatch(tocMd, /<!doctype|<html|copy-article-button/i);
    const llmsTxt = read('llms.txt');
    assert.match(llmsTxt, /^# Awayer\n/);
    assert.match(llmsTxt, /> Models make it possible\. Harness makes it reliable\./);
    assert.match(llmsTxt, /https:\/\/awayercode\.github\.io\/blog\/toc-fixture\.md/);
    assert.match(llmsTxt, /https:\/\/awayercode\.github\.io\/blog\/topic\/nested\.md/);
    assert.match(llmsTxt, /https:\/\/awayercode\.github\.io\/llms-full\.txt/);
    const llmsFullTxt = read('llms-full.txt');
    assert.match(llmsFullTxt, /# TOC fixture/);
    assert.match(llmsFullTxt, /Body of blog nested\./);
    assert.match(llmsFullTxt, /\n---\n/);
    assert.doesNotMatch(read('blog/entry-1/index.html'), /class="post-toc-rail/);
    assert.doesNotMatch(tocHtml, /data-toc-fab|data-toc-sheet|toc-mobile/);
    const tocCss = readdirSync(join(temp, 'dist/_astro')).filter((f) => f.endsWith('.css')).map((f) => read(`_astro/${f}`)).join('\n');
    assert.match(tocCss, /\.post-toc-rail\[[^\]]+\]\{display:none\}/, 'TOC must be hidden on narrow screens');
    assert.match(tocCss, /@media\s*\(min-width:\s*1280px\)\{\.post-toc-rail\[[^\]]+\]\{display:block/, 'TOC shown only at >=1280px');
    assert.match(tocCss, /\.post-toc\[[^\]]+\]\{[^}]*overflow:visible/, 'Sticky TOC shell must not clip the title');
    assert.match(tocCss, /\.post-toc-nav\[[^\]]+\]\{[^}]*overflow-y:auto/, 'Only the TOC nav list scrolls');
    assert.match(tocCss, /\.post-toc-title\[[^\]]+\]\{[^}]*line-height:1\.6/, 'TOC title keeps a CJK-safe line-height');
    assert.match(tocCss, /\.post-toc-rail\[[^\]]+\]\{[^}]*width:12\.5rem/, 'TOC rail width must fit beside max-w-3xl at 1280px');
    assert.match(tocCss, /\.post-toc-rail\[[^\]]+\]\{[^}]*margin:0 1\.75rem 0 0/, 'TOC rail margin must leave side-space headroom');
    assert.match(tocCss, /\.post-toc\[[^\]]+\]\{[^}]*padding:[^}]*\.625rem/, 'Sticky TOC keeps left padding so glyphs are not flush-clipped');
    assert.match(tocHtml, /class="post-toc[^"]*"[^>]*>\s*<p class="post-toc-title[^"]*"[\s\S]*?<nav class="post-toc-nav/, 'TOC title must sit outside the scrolling nav');
    assert.match(tocCss, /\.heading-anchor/);
    assert.match(tocCss, /html\.dark\{[^}]*--bg-main:#0b0b0c/);
    assert.match(tocCss, /prefers-reduced-motion/);
    rmSync(tocFile);
    assert.doesNotMatch(read('index.html'), /查看全部文章/);
    assert.doesNotMatch(read('index.html'), /查看全部项目|View all projects/);
    const tagDirs = readdirSync(join(temp, 'dist/tags'), { withFileTypes: true }).filter((entry) => entry.isDirectory());
    assert.equal(tagDirs.length, labels.length + 1);
    const { slugify } = await import(new URL('../src/utils/common-utils.ts', import.meta.url));
    for (let i = 0; i < labels.length; i++) {
        const tagId = slugify(labels[i]);
        const encoded = encodeURIComponent(tagId);
        const tagHtml = read(`tags/${tagId}/index.html`);
        assert.doesNotMatch(tagHtml, /http-equiv="refresh"/i, `Tag page must be static HTML, not a redirect: ${tagId}`);
        assert.match(tagHtml, new RegExp(`UniqueTag${i}End`), `Tag page missing matching post: ${tagId}`);
        const otherIndex = (i + 1) % labels.length;
        assert.doesNotMatch(tagHtml, new RegExp(`UniqueTag${otherIndex}End`), `Tag page leaked unrelated post: ${tagId}`);
        assert.match(tagHtml, new RegExp(`<a[^>]*href="/tags/${encoded.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/"[^>]*data-tag="${tagId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*aria-current="page"`));
        assert.doesNotMatch(tagHtml, /data-tag-all[^>]*aria-current="page"/);
        assert.match(tagHtml, new RegExp(`<link rel="canonical" href="https://awayercode\\.github\\.io/tags/${encoded.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/"`));
        assert.match(nav(tagHtml, '/blog'), /aria-current="location"/);
        assert.ok(blogListHtml.includes(`href="/tags/${encoded}/"`), `Blog list missing tag link: ${tagId}`);
        const postHtml = read(`blog/tag-${i}/index.html`);
        assert.ok(postHtml.includes(`class="post-meta-tag" href="/tags/${encoded}/"`), `Post page tag link wrong: ${tagId}`);
    }
    const pagedTagPage1 = read('tags/pagedtag/index.html');
    const pagedTagPage2 = read('tags/pagedtag/2/index.html');
    assert.equal([...pagedTagPage1.matchAll(/class="post-row\b/g)].length, 8);
    assert.equal([...pagedTagPage2.matchAll(/class="post-row\b/g)].length, 1);
    assert.match(pagedTagPage1, /href="\/tags\/pagedtag\/2\/"/);
    assert.match(pagedTagPage2, /href="\/tags\/pagedtag\/"/);
    assert.match(pagedTagPage2, /data-tag="pagedtag"[^>]*aria-current="page"/);

    // Verify no history.pushState(null / history.replaceState(null remains in client scripts.
    for (const rel of ['src/components/BlogArchive.astro', 'src/scripts/post-reading.ts', 'src/scripts/heading-anchors.ts']) {
        const src = readFileSync(join(root, rel), 'utf8');
        assert.doesNotMatch(src, /history\.(?:pushState|replaceState)\(\s*null\b/, `${rel} must not wipe history.state with null`);
    }

    // Verify post-reading.ts bottom-scroll TOC highlight, short-article guard, ResizeObserver cleanup, and history.state preservation.
    {
        const { initPostReading, destroyPostReading } = await import(new URL('../src/scripts/post-reading.ts', import.meta.url));
        const listeners = new Map();
        let scrollTop = 0;
        let scrollHeight = 2000;
        let clientHeight = 800;
        let headingTops = { first: -400, second: 100, last: 500 };
        let observed = null;
        let disconnected = false;
        let resizeCb = null;
        const makeLink = (slug) => {
            const attrs = new Map();
            return {
                dataset: { tocLink: slug },
                closest: () => null,
                setAttribute: (k, v) => attrs.set(k, v),
                removeAttribute: (k) => attrs.delete(k),
                getAttribute: (k) => attrs.get(k) ?? null
            };
        };
        const tocLinks = [makeLink('first'), makeLink('second'), makeLink('last')];
        tocLinks.forEach((l) => { l.closest = () => l; });
        const headings = Object.fromEntries(
            ['first', 'second', 'last'].map((slug) => [
                slug,
                {
                    getBoundingClientRect: () => ({ top: headingTops[slug] }),
                    scrollIntoView: () => {}
                }
            ])
        );
        const articleEl = { getBoundingClientRect: () => ({ top: -scrollTop, height: scrollHeight }) };
        const barEl = { style: { transform: '' } };
        let tocClickHandler;
        const tocEl = {
            addEventListener: (ev, fn) => { if (ev === 'click') tocClickHandler = fn; },
            removeEventListener: (ev, fn) => { if (ev === 'click' && tocClickHandler === fn) tocClickHandler = undefined; }
        };
        const scroller = {
            get scrollHeight() { return scrollHeight; },
            get clientHeight() { return clientHeight; },
            get scrollTop() { return scrollTop; }
        };
        const savedState = { index: 2, scrollX: 0, scrollY: 120 };
        const replaceCalls = [];
        const prevGlobals = {
            window: globalThis.window,
            document: globalThis.document,
            history: globalThis.history,
            ResizeObserver: globalThis.ResizeObserver,
            requestAnimationFrame: globalThis.requestAnimationFrame,
            cancelAnimationFrame: globalThis.cancelAnimationFrame
        };
        try {
            globalThis.window = {
                innerHeight: 800,
                matchMedia: () => ({ matches: true }),
                addEventListener: (ev, fn) => listeners.set(ev, fn),
                removeEventListener: (ev) => listeners.delete(ev)
            };
            globalThis.document = {
                scrollingElement: scroller,
                documentElement: scroller,
                querySelector: (sel) => sel === '[data-post-article]' ? articleEl : sel === '[data-reading-progress]' ? barEl : sel === '[data-post-toc]' ? tocEl : null,
                querySelectorAll: (sel) => sel === '[data-toc-link]' ? tocLinks : [],
                getElementById: (id) => headings[id] ?? null
            };
            globalThis.history = {
                state: savedState,
                replaceState: (state, title, url) => { replaceCalls.push({ state, title, url }); }
            };
            const rafQueue = [];
            const flushRaf = () => { while (rafQueue.length) rafQueue.shift()(); };
            globalThis.ResizeObserver = class {
                constructor(cb) { resizeCb = cb; }
                observe(el) { observed = el; }
                disconnect() { disconnected = true; }
            };
            globalThis.requestAnimationFrame = (cb) => { rafQueue.push(cb); return rafQueue.length; };
            globalThis.cancelAnimationFrame = () => { rafQueue.length = 0; };

            initPostReading();
            assert.equal(observed, articleEl, 'ResizeObserver must observe article');
            // Mid-page: second heading is <= 25% viewport (100 <= 200), last is at 500 -> second highlighted.
            assert.equal(tocLinks[1].getAttribute('aria-current'), 'location');
            assert.equal(tocLinks[2].getAttribute('aria-current'), null);

            // Scrolled to bottom (within 4px epsilon), last heading still below 25% (500 < 800) -> last highlighted.
            scrollTop = scrollHeight - clientHeight - 2;
            listeners.get('scroll')();
            flushRaf();
            assert.equal(tocLinks[2].getAttribute('aria-current'), 'location');
            assert.equal(tocLinks[1].getAttribute('aria-current'), null);

            // ResizeObserver callback recomputes when layout shifts.
            scrollTop = 100;
            resizeCb();
            flushRaf();
            assert.equal(tocLinks[1].getAttribute('aria-current'), 'location');

            // Short article (maxScroll <= 4): must NOT falsely trigger bottom highlight on last heading.
            scrollHeight = 800;
            scrollTop = 0;
            headingTops = { first: 80, second: 300, last: 500 };
            listeners.get('scroll')();
            flushRaf();
            assert.equal(tocLinks[0].getAttribute('aria-current'), 'location');
            assert.equal(tocLinks[2].getAttribute('aria-current'), null);

            // Clicking a TOC link must preserve history.state instead of replacing with null.
            let prevented = false;
            tocClickHandler({ target: tocLinks[2], preventDefault: () => { prevented = true; } });
            assert.equal(prevented, true);
            assert.equal(replaceCalls.length, 1);
            assert.deepEqual(replaceCalls[0].state, savedState);
            assert.equal(replaceCalls[0].url, '#last');

            destroyPostReading();
            assert.equal(disconnected, true, 'destroyPostReading must disconnect ResizeObserver');
        } finally {
            Object.assign(globalThis, prevGlobals);
        }
    }
    assert.match(read('rss.xml'), /https:\/\/awayercode.github.io\/blog\/topic\/nested\//);
    assert.doesNotMatch(read('sitemap-0.xml'), /example\.com/);
    for (const collection of ['blog', 'projects']) {
        entry(collection, 'page/reserved', 'Reserved fixture');
        assert.match(build(false), /reserved pagination path/);
        rmSync(join(temp, `src/content/${collection}/page`), { recursive: true });
    }
    console.log('PASS: empty states, post TOC/progress, metadata, nested/numeric routes, pagination, navigation, distinct tags and reserved paths');
} finally {
    rmSync(temp, { recursive: true, force: true });
}
