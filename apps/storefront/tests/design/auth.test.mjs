// Fase 5B del rediseño: páginas de acceso.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const src = path.join(import.meta.dirname, '..', '..', 'src');
const read = f => readFile(path.join(src, f), 'utf8').catch(() => '');
const json = async f => JSON.parse(await read(f));

test('imagen del panel desde storefrontSettings, en caché y con respaldo si falla', async () => {
    const data = await read('features/authentication/auth-panel-image.ts');
    assert.match(data, /storefrontSettings/);
    assert.match(data, /'use cache'/);
    assert.match(data, /cacheTag\('storefront-settings'\)/);
    assert.match(data, /catch/);
    assert.match(await read('platform/revalidation/handler.ts'), /\{match: 'storefront-settings', kind: 'exact'\}/);
});

test('AuthShell: imagen con velo oscuro o fondo de marca, y pestañas que conservan redirectTo', async () => {
    const shell = await read('features/authentication/components/auth-shell.tsx');
    assert.match(shell, /getAuthPanelImage\(\)/);
    assert.match(shell, /bg-gradient-to-t from-black\/85/);
    assert.match(shell, /bg-brand/);
    assert.match(shell, /<AuthTabs tab=\{tab\} \/>/);
    const tabs = await read('features/authentication/components/auth-tabs.tsx');
    assert.match(tabs, /aria-current=\{tab === 'signIn' \? 'page' : undefined\}/);
    assert.match(tabs, /redirectTo \? `\?redirectTo=\$\{encodeURIComponent\(redirectTo\)\}` : ''/);
});

test('las seis páginas de acceso usan AuthShell; login y registro con pestañas', async () => {
    for (const p of ['sign-in', 'register', 'forgot-password', 'reset-password', 'verify', 'verify-pending']) {
        assert.match(await read(`features/authentication/routes/${p}/page.tsx`), /<AuthShell/, p);
    }
    assert.match(await read('features/authentication/routes/sign-in/page.tsx'), /tab="signIn"/);
    assert.match(await read('features/authentication/routes/register/page.tsx'), /tab="register"/);
    for (const loc of ['es', 'en']) assert.ok((await json(`features/authentication/messages/${loc}.json`)).Auth.authTabs);
});

// Arreglo tras probar en develop: la imagen salía borrosa y recortada por el centro.
test('la imagen del panel usa la preview (WebP de hasta 2048 px) con su punto focal y no se descarga en móvil', async () => {
    const data = await read('features/authentication/auth-panel-image.ts');
    assert.match(data, /authPanelImage \{\s*preview\b/);
    assert.doesNotMatch(data, /\bsource\b/);
    assert.match(data, /focalPoint \{\s*x\s*y\s*\}/);
    const shell = await read('features/authentication/components/auth-shell.tsx');
    assert.match(shell, /src=\{image\.url\}/);
    assert.match(shell, /objectPosition: image\.position/);
    assert.match(shell, /sizes="\(min-width: 1024px\) 50vw, 1px"/);
    assert.doesNotMatch(shell, /\bpriority\b/);
});

// Con la sesión iniciada, /login seguía mostrando el formulario («Hola, Guillem» arriba).
test('login y registro redirigen a quien ya tiene la sesión iniciada', async () => {
    for (const p of ['sign-in', 'register']) {
        assert.match(await read(`features/authentication/routes/${p}/page.tsx`), /<RedirectSignedIn searchParams=\{searchParams\}\s*\/>/, p);
    }
});

test('con sesión se vuelve al destino pendiente, sin bucles ni salidas a otros sitios', async () => {
    const {signedInDestination} = await import('../../src/features/authentication/signed-in-destination.ts');
    for (const ok of ['/checkout', '/productos/iron-whey?v=1', '/mi-cuenta/pedidos', '/login-ayuda']) {
        assert.equal(signedInDestination(ok), ok);
    }
    for (const bad of [undefined, '', ['/checkout', '/x'], 'https://otro.sitio', '//otro.sitio', '/\\otro.sitio', '/login', '/login?redirectTo=/login', '/en/login', '/registro']) {
        assert.equal(signedInDestination(bad), '/mi-cuenta', String(bad));
    }
});
