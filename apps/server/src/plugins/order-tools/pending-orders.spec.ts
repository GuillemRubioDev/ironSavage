import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatDateTime, waitingLabel } from './pending-orders';

describe('waitingLabel', () => {
    const now = new Date('2026-12-28T09:00:00+01:00'); // lunes por la mañana

    it('hoy y ayer no van en rojo', () => {
        assert.deepEqual(waitingLabel(new Date('2026-12-28T00:30:00+01:00'), now), { text: 'hoy', late: false });
        assert.deepEqual(waitingLabel(new Date('2026-12-27T23:50:00+01:00'), now), { text: 'ayer', late: false });
    });

    it('un pedido del sábado sale el lunes como «hace 2 días», en rojo', () => {
        assert.deepEqual(waitingLabel(new Date('2026-12-26T12:00:00+01:00'), now), { text: 'hace 2 días', late: true });
    });

    it('cuenta días de calendario de Madrid, no horas', () => {
        // 23:30 en Madrid del domingo = 22:30 UTC: sigue siendo «ayer».
        assert.equal(waitingLabel(new Date('2026-12-27T22:30:00Z'), now).text, 'ayer');
    });
});

describe('formatDateTime', () => {
    it('usa la hora de Madrid', () => {
        assert.equal(formatDateTime(new Date('2026-12-26T23:30:00Z')), '27/12/2026, 00:30');
    });
});
