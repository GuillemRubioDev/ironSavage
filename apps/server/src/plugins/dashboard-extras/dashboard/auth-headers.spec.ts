import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildAuthHeaders } from './auth-headers';

describe('buildAuthHeaders', () => {
    it('manda la sesión del panel como Bearer y el canal seleccionado', () => {
        assert.deepEqual(buildAuthHeaders('abc123', 'canal-xyz'), {
            Authorization: 'Bearer abc123',
            'vendure-token': 'canal-xyz',
        });
    });

    it('sin sesión guardada no inventa una cabecera Authorization', () => {
        assert.deepEqual(buildAuthHeaders(null, 'canal-xyz'), { 'vendure-token': 'canal-xyz' });
    });

    it('sin canal guardado deja que el servidor use el canal por defecto', () => {
        assert.deepEqual(buildAuthHeaders('abc123', null), { Authorization: 'Bearer abc123' });
    });
});
