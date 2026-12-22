import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

/* eslint-disable @typescript-eslint/no-var-requires */
const { TransactionalEmailSubscriber } = require('./transactional-email.subscriber');

const invoice = {
    type: 'ORDINARY', series: 'A', number: 7, orderId: 42, orderCode: 'ABC123', total: 2499, currencyCode: 'EUR',
    customerSnapshot: { firstName: 'Ana', lastName: 'Ruiz', emailAddress: 'ana@example.com' },
};
const lines = [{ productName: 'ISO SAVAGE', quantity: 1, lineTotal: 2499 }];

function setup(order: any = {}) {
    const jobs: any[] = [];
    const emailService = {
        sendTemplate: async (_ctx: unknown, job: any) => {
            jobs.push(job);
            return { success: true };
        },
        wasSentForOrder: async (_ctx: unknown, type: string) => jobs.some(j => j.type === type),
    };
    const fullOrder = {
        id: 42, code: 'ABC123', lines: [], totalWithTax: 2499, currencyCode: 'EUR',
        customer: { firstName: 'Ana', lastName: 'Ruiz', emailAddress: 'ana@example.com' }, ...order,
    };
    const subscriber = new TransactionalEmailSubscriber({}, emailService, { findOne: async () => fullOrder }, {}, {});
    return { subscriber, jobs };
}

async function withPdf(work: (pdfPath: string) => Promise<void>) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'factura-'));
    try {
        const pdfPath = path.join(dir, 'f.pdf');
        await fs.writeFile(pdfPath, '%PDF');
        await work(pdfPath);
    } finally {
        await fs.rm(dir, { recursive: true, force: true });
    }
}

test('ir a pagar o cobrar no envía nada por sí solo: la compra se confirma con la factura', async () => {
    const { subscriber, jobs } = setup();
    await subscriber.onOrderStateTransition({ toState: 'ArrangingPayment', order: { id: 42 } });
    await subscriber.onOrderStateTransition({ toState: 'PaymentSettled', order: { id: 42 } });
    assert.equal(jobs.length, 0);
});

test('al generarse la factura sale un único email con el PDF', async () => {
    await withPdf(async pdfPath => {
        const { subscriber, jobs } = setup();
        await subscriber.onInvoiceGenerated({ invoice, lines, pdfPath });
        assert.deepEqual(jobs.map(j => j.type), ['order-confirmed']);
        assert.equal(jobs[0].data.invoiceNumber, 'A-000007');
        assert.equal(jobs[0].attachments.length, 1);
    });
});

test('si la factura falla se confirma sin ella y, si se genera después, se envía aparte', async () => {
    await withPdf(async pdfPath => {
        const { subscriber, jobs } = setup();
        await subscriber.onInvoiceGenerationFailed({ order: { id: 42 } });
        assert.equal(jobs[0].type, 'order-confirmed');
        assert.equal(jobs[0].attachments, undefined);
        await subscriber.onInvoiceGenerated({ invoice, lines, pdfPath });
        assert.deepEqual(jobs.map(j => j.type), ['order-confirmed', 'invoice-available']);
    });
});

test('si no se puede leer el PDF, el pedido se confirma igualmente', async () => {
    const { subscriber, jobs } = setup();
    await subscriber.onInvoiceGenerated({ invoice, lines, pdfPath: '/no/existe.pdf' });
    assert.equal(jobs[0].type, 'order-confirmed');
    assert.equal(jobs[0].data.invoiceNumber, undefined);
});

test('solo se avisa de la cancelación de un pedido que se llegó a pagar', async () => {
    const unpaid = setup();
    await unpaid.subscriber.onOrderStateTransition({ toState: 'Cancelled', order: { id: 42 } });
    assert.equal(unpaid.jobs.length, 0);
    const paid = setup({ orderPlacedAt: new Date() });
    await paid.subscriber.onOrderStateTransition({ toState: 'Cancelled', order: { id: 42 } });
    assert.deepEqual(paid.jobs.map(j => j.type), ['order-cancelled']);
});
