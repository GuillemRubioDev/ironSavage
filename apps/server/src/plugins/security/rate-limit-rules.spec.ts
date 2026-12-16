import assert from 'node:assert/strict';
import { test } from 'node:test';

import { extractIdentifier } from './rate-limit-rules';

test('encuentra el correo suelto y también dentro de `input`, como lo manda el registro', () => {
    assert.equal(extractIdentifier({ emailAddress: 'ana@example.com' }, ['emailAddress']), 'ana@example.com');
    assert.equal(extractIdentifier({ input: { emailAddress: 'ana@example.com' } }, ['emailAddress']), 'ana@example.com');
});

test('no distingue mayúsculas ni espacios: Vendure tampoco, y cambiarlas no debe saltarse el límite', () => {
    assert.equal(extractIdentifier({ input: { emailAddress: ' ANA@Example.com ' } }, ['emailAddress']), 'ana@example.com');
});

test('sin identificador devuelve undefined', () => {
    assert.equal(extractIdentifier({ input: null }, ['emailAddress']), undefined);
    assert.equal(extractIdentifier(undefined, ['emailAddress']), undefined);
});
