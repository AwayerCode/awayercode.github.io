// Smooth image loading placeholder state for article content (compatible with ClientRouter).
let cleanup: (() => void) | undefined;

export function destroyPostImages() {
    cleanup?.();
    cleanup = undefined;
}

export function initPostImages() {
    destroyPostImages();
    const images = [...document.querySelectorAll<HTMLImageElement>('.article-body img')];
    if (images.length === 0) return;

    const detach: Array<() => void> = [];

    for (const img of images) {
        const finish = (loaded: boolean) => {
            img.classList.remove('img-loading');
            if (loaded) img.classList.add('img-loaded');
        };

        if (img.complete) {
            finish(img.naturalWidth > 0);
            continue;
        }

        img.classList.add('img-loading');

        const onLoad = () => finish(true);
        const onError = () => finish(false);
        const remove = () => {
            img.removeEventListener('load', onLoad);
            img.removeEventListener('error', onError);
        };

        img.addEventListener('load', onLoad, { once: true });
        img.addEventListener('error', onError, { once: true });

        // Self-check after attaching listeners to guard against completion races.
        if (img.complete) {
            remove();
            finish(img.naturalWidth > 0);
            continue;
        }

        detach.push(remove);
    }

    cleanup = () => {
        for (const remove of detach) remove();
    };
}
