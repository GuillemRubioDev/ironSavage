import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RequestContext } from '@vendure/core';
import { PosixAssetNamingStrategy, withUniqueToken } from './posix-asset-naming-strategy';

const ctx = {} as RequestContext;

describe('withUniqueToken', () => {
    it('mete la marca antes de la extensión', () => {
        assert.equal(withUniqueToken('iso-savage.png', 'a3f91c'), 'iso-savage-a3f91c.png');
        assert.equal(withUniqueToken('archivo', 'a3f91c'), 'archivo-a3f91c');
        assert.equal(withUniqueToken('.oculto', 'a3f91c'), '.oculto-a3f91c');
    });
});

describe('PosixAssetNamingStrategy', () => {
    const strategy = new PosixAssetNamingStrategy();

    it('la misma foto subida dos veces recibe nombres distintos', () => {
        const a = strategy.generateSourceFileName(ctx, 'iso-savage-chocolate.png');
        const b = strategy.generateSourceFileName(ctx, 'iso-savage-chocolate.png');
        assert.notEqual(a, b);
        assert.match(a, /^source\/[0-9a-f]{2}\/iso-savage-chocolate-[0-9a-f]{6}\.png$/);
    });

    it('la preview conserva la marca, usa barras normales y es .webp', () => {
        const source = strategy.generateSourceFileName(ctx, 'iso-savage-chocolate.png');
        const file = source.split('/').pop() as string;
        const preview = strategy.generatePreviewFileName(ctx, file);
        assert.match(preview, /^preview\/[0-9a-f]{2}\/iso-savage-chocolate-[0-9a-f]{6}__preview\.webp$/);
        assert.ok(!preview.includes('\\'));
    });
});
