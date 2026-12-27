// Reading progress bar and TOC highlighting for blog posts.
const BOTTOM_EPSILON = 4;
let cleanup: (() => void) | undefined;

export function destroyPostReading() {
    cleanup?.();
    cleanup = undefined;
}

export function initPostReading() {
    destroyPostReading();
    const article = document.querySelector<HTMLElement>('[data-post-article]');
    if (!article) return;
    const bar = document.querySelector<HTMLElement>('[data-reading-progress]');
    const toc = document.querySelector<HTMLElement>('[data-post-toc]');
    const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
    const targets = links
        .map((link) => ({ slug: link.dataset.tocLink ?? '', el: document.getElementById(link.dataset.tocLink ?? '') }))
        .filter((t): t is { slug: string; el: HTMLElement } => !!t.el);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    let frame = 0;
    const update = () => {
        frame = 0;
        const rect = article.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        const ratio = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
        if (bar) bar.style.transform = `scaleX(${ratio})`;
        const scroller = document.scrollingElement ?? document.documentElement;
        const maxScroll = scroller.scrollHeight - scroller.clientHeight;
        const last = targets.at(-1);
        let current: string | undefined;
        if (
            last &&
            maxScroll > BOTTOM_EPSILON &&
            scroller.scrollTop >= maxScroll - BOTTOM_EPSILON &&
            last.el.getBoundingClientRect().top < window.innerHeight
        ) {
            current = last.slug;
        } else {
            const line = window.innerHeight * 0.25;
            for (const t of targets) {
                if (t.el.getBoundingClientRect().top <= line) current = t.slug;
                else break;
            }
        }
        for (const link of links) {
            if (current && link.dataset.tocLink === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    const onTocClick = (event: MouseEvent) => {
        const link = (event.target as Element).closest<HTMLAnchorElement>('[data-toc-link]');
        const el = link && document.getElementById(link.dataset.tocLink ?? '');
        if (!link || !el) return;
        event.preventDefault();
        el.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(history.state, '', `#${encodeURIComponent(link.dataset.tocLink ?? '')}`);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : undefined;
    ro?.observe(article);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    toc?.addEventListener('click', onTocClick);
    update();
    cleanup = () => {
        ro?.disconnect();
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        toc?.removeEventListener('click', onTocClick);
        cancelAnimationFrame(frame);
    };
}
