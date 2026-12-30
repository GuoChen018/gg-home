import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import astroOGImage from "astro-og-image";
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readImageSize } from './src/utils/media-dimensions.mjs';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

function externalLinksInNewTab() {
    const visit = (node) => {
        if (node.type === 'element' && node.tagName === 'a' && /^https?:\/\//.test(node.properties?.href ?? '')) {
            node.properties.target = '_blank';
            node.properties.rel = ['noopener', 'noreferrer'];
        }
        node.children?.forEach(visit);
    };
    return visit;
}

// Markdown images have no width/height of their own. Stamp the file's
// intrinsic size so the browser can reserve the box before the image loads.
function imageDimensions() {
    const visit = (node) => {
        if (node.type === 'element' && node.tagName === 'img') {
            const src = node.properties?.src;
            const href = Array.isArray(src) ? src[0] : src;
            if (typeof href === 'string' && href.startsWith('/') && !node.properties.width) {
                const file = path.join(publicDir, decodeURIComponent(href.split('?')[0]));
                if (existsSync(file)) {
                    const size = readImageSize(file);
                    if (size) {
                        node.properties.width = size.width;
                        node.properties.height = size.height;
                    }
                }
            }
        }
        node.children?.forEach(visit);
    };
    return visit;
}

// https://astro.build/config
export default defineConfig({
    site: 'https://www.guochen.design',
    integrations: [react()],
    markdown: {
      rehypePlugins: [externalLinksInNewTab, imageDimensions],
      shikiConfig: {
        // Choose from Shiki's built-in themes (or add your own)
        // https://shiki.style/themes
        theme: 'github-light',
        // Alternatively, provide multiple themes
        // https://shiki.style/guide/dual-themes
        themes: {
          light: 'github-light',
          dark: 'github-light',
        },
        // Add custom languages
        // Note: Shiki has countless langs built-in, including .astro!
        // https://shiki.style/languages
        langs: [],
        // Enable word wrap to prevent horizontal scrolling
        wrap: true,
        // Add custom transformers: https://shiki.style/guide/transformers
        // Find common transformers: https://shiki.style/packages/transformers
        transformers: [],
      },
    },
});