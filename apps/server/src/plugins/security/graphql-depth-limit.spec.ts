import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSchema, parse, validate } from 'graphql';

/* eslint-disable @typescript-eslint/no-var-requires */
const { depthLimitRule } = require('./graphql-depth-limit');

const schema = buildSchema(`
    type Product { id: ID! collections: [Collection!]! }
    type Collection { id: ID! products: [Product!]! }
    type Query { product: Product }
`);

function errors(query: string, max: number) {
    return validate(schema, parse(query), [depthLimitRule(max)]);
}

test('acepta una consulta dentro del límite', () => {
    assert.equal(errors('{ product { id collections { id } } }', 3).length, 0);
});

test('rechaza una consulta más anidada que el límite', () => {
    const query = '{ product { collections { products { collections { products { id } } } } } }';
    assert.equal(errors(query, 4).length, 1);
    assert.equal(errors(query, 6).length, 0);
});

test('los fragmentos cuentan con la profundidad a la que se usan', () => {
    const query = `
        fragment F on Collection { products { collections { id } } }
        { product { collections { ...F } } }
    `;
    assert.equal(errors(query, 4).length, 1);
    assert.equal(errors(query, 5).length, 0);
});

test('los campos de introspección no cuentan', () => {
    assert.equal(errors('{ __schema { types { fields { type { ofType { ofType { name } } } } } } }', 2).length, 0);
});
