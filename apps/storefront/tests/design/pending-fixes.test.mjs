// Detalles menores de las revisiones finales de las fases 2, 3A y 3B, cerrados en la fase 4A.
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const root = path.join(import.meta.dirname, '..', '..');
const src = path.join(root, 'src');
const read = f => readFile(path.join(src, f), 'utf8').catch(() => '');
const exists = f => access(path.join(src, f)).then(() => true, () => false);
const json = async f => JSON.parse(await read(f));

test('portada: plural de puntos, número de objetivo oculto, etiqueta revalidable y textos de puntos con cuenta', async () => {
    for (const loc of ['es', 'en']) {
        assert.match((await json(`features/loyalty/messages/${loc}.json`)).Loyalty.teaser.stats.earn, /\{count, plural/);
        assert.match((await json(`site/home/messages/${loc}.json`)).Home.trust.points.text, loc === 'es' ? /cuenta/ : /account/);
    }
    const teaser = await read('features/loyalty/loyalty-teaser.tsx');
    assert.match(teaser, /t\('stats\.earn', \{count: config\.pointsPerEuro\}\)/);
    assert.match(teaser, /getLoyaltyProgramConfig\(\)\.catch\(\(\) => null\)/);
    assert.match(teaser, /text-3xl sm:text-4xl md:text-5xl/);
    assert.match(await read('components/brand/collection-tile.tsx'), /<span aria-hidden="true" className="font-mono/);
    assert.match(await read('platform/revalidation/handler.ts'), /\{match: 'loyalty-config', kind: 'exact'\}/);
    assert.match(await read('site/home/hero-banner.tsx'), /&& Boolean\(banner\.image\)/);
});

test('restos sin uso eliminados: parallax y embla-carousel-autoplay', async () => {
    assert.equal(await exists('components/parallax-layer.tsx'), false);
    assert.doesNotMatch(await read('app/[locale]/globals.css'), /parallax-layer/);
    assert.doesNotMatch(await readFile(path.join(root, 'package.json'), 'utf8'), /embla-carousel-autoplay/);
});

test('listados: "Ver X" cuenta visibles, título del selector con el producto, misma visibilidad que la ficha y filtros quitables con 0 resultados', async () => {
    assert.match(await read('features/search/facet-filters.tsx'), /t\('showResults', \{count: visibleTotal\}\)/);
    assert.match(await read('features/search/catalog-results.tsx'), /visibleTotalPromise=\{visibleTotal\(productDataPromise\)\}/);
    assert.match(await read('features/products/quick-add-data.ts'), /!product\.customFields\?\.visibleInStorefront/);
    assert.match(await read('features/products/components/quick-add-button.tsx'), /t\('quickAddTitle', \{name: product\.name\}\)/);
    for (const loc of ['es', 'en']) assert.match((await json(`features/products/messages/${loc}.json`)).Product.quickAddTitle, /\{name\}/);
    const grid = await read('features/products/product-grid.tsx');
    assert.match(grid, /export async function visibleTotal/);
    const empty = grid.slice(grid.indexOf('if (!visibleItems.length)'), grid.indexOf('if (!visibleItems.length)') + 600);
    // El estado vacío (NoResults) sigue dejando quitar los filtros, y además ayuda a
    // buscar otra cosa: formulario de búsqueda, categorías y destacados.
    assert.match(empty, /<NoResults/);
    const noResults = await read('features/search/no-results.tsx');
    for (const part of [/<ActiveFilters/, /name="q"/, /getTopCollections/, /<FeaturedProducts/]) assert.match(noResults, part);
});

test('ficha a prueba de fallos: sin configuración de puntos o sin variantes no se rompe', async () => {
    assert.match(await read('features/products/routes/page.tsx'), /getLoyaltyProgramConfig\(\)\.catch\(\(\) => null\)/);
    assert.match(await read('features/products/routes/page.tsx'), /pointsPerEuro=\{loyalty\?\.pointsPerEuro \?\? 0\}/);
    assert.match(await read('features/products/components/product-info.tsx'), /product\.variants\.length > 0 \? Math\.min/);
});

test('información de la ficha a la vista (Ctrl+F la encuentra) con encabezados h2', async () => {
    assert.match(await read('features/products/components/product-details.tsx'), /<h2 /);
    assert.match(await read('features/products/components/food-information.tsx'), /<h2 /);
});

test('galería: sin parpadeo al saltar, zoom nítido, región con teclado y puntos de 24 px', async () => {
    const gallery = await read('features/products/components/product-gallery.tsx');
    assert.match(gallery, /programmaticScroll\.current/);
    assert.match(gallery, /tabIndex=\{0\}/);
    assert.match(gallery, /size-6/);
    // Zoom nítido: al hacer zoom se pide una versión del doble de ancho (ZOOM_SIZES).
    assert.match(gallery, /sizes=\{zoomed\.has\(index\) \? ZOOM_SIZES : SIZES\}/);
});

test('opciones no disponibles anunciadas, "formato" no es cantidad y claves huérfanas fuera', async () => {
    for (const f of ['features/products/components/product-info.tsx', 'features/products/components/quick-add-button.tsx']) {
        assert.match(await read(f), /t\('optionUnavailable'\)/, f);
    }
    assert.doesNotMatch(await read('features/products/product-facts.ts'), /formato/);
    assert.match(await read('features/products/components/key-figures.tsx'), /break-words/);
    for (const loc of ['es', 'en']) {
        const p = (await json(`features/products/messages/${loc}.json`)).Product;
        assert.ok(p.optionUnavailable, `${loc}: falta optionUnavailable`);
        for (const k of ['noImagesAvailable', 'previousImage', 'nextImage']) assert.equal(p[k], undefined, `${loc}: sobra ${k}`);
        assert.equal(p.food.title, undefined, `${loc}: sobra food.title`);
    }
});
