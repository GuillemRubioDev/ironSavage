import { Injectable } from '@nestjs/common';
import { Order, OrderService, RelationPaths, RequestContext, ShippingMethodService } from '@vendure/core';
import { SortOrder } from '@vendure/common/lib/generated-types';

// El mismo logo que las facturas, ya incrustado en base64 (ver logo-base64.ts).
import { LOGO_PNG_BASE64 } from '../invoicing/logo-base64';
import { ORDER_STATE_COLORS } from './order-state-colors';
import { formatDateTime, STATE_LABELS, waitingLabel } from './pending-orders';
import { ORDER_STATES_TO_PREPARE } from './warehouse-order-process';

/** Logo de la etiqueta; se imprime en blanco y negro con filter: grayscale (la mayoría de impresoras de almacén no son de color). */
const LOGO_DATA_URL = `data:image/png;base64,${LOGO_PNG_BASE64}`;

const RELATIONS: RelationPaths<Order> = [
    'lines.productVariant',
    'shippingLines',
    'shippingLines.shippingMethod',
    'customer',
];

function escapeHtml(value: string | null | undefined): string {
    if (!value) return '';
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function htmlPage(title: string, body: string, autoPrint: boolean): string {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @page { margin: 12mm; }
  body { font-family: -apple-system, "Segoe UI", Arial, sans-serif; color: #111; margin: 0; }
  .no-print { padding: 12px; background: #f3f4f6; text-align: center; }
  .no-print button { font-size: 14px; padding: 6px 16px; cursor: pointer; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
${autoPrint ? '<div class="no-print"><button onclick="window.print()">Imprimir</button></div>' : ''}
${body}
${autoPrint ? '<script>window.onload = () => window.print();</script>' : ''}
</body>
</html>`;
}

@Injectable()
export class OrderToolsService {
    constructor(
        private orderService: OrderService,
        private shippingMethodService: ShippingMethodService,
    ) {}

    /**
     * ShippingLine.shippingMethod llega con `name` vacío incluso con
     * OrderService.findOne() y 'shippingLines.shippingMethod' en las relaciones:
     * ShippingMethod.name es un LocaleString traducible y, a diferencia de
     * ProductVariant (que OrderService sí traduce al cargar las líneas), Vendure no
     * aplica ese paso a los métodos de envío. ShippingMethodService.findOne() sí lo
     * resuelve bien, así que se usa ese, una consulta por método distinto (en caché:
     * casi todos los días solo se usan uno o dos métodos).
     */
    async resolveShippingMethodNames(ctx: RequestContext, orders: Order[]): Promise<Map<string, string>> {
        const names = new Map<string, string>();
        for (const order of orders) {
            const methodId = order.shippingLines[0]?.shippingMethodId;
            if (!methodId || names.has(String(methodId))) continue;
            const method = await this.shippingMethodService.findOne(ctx, methodId);
            if (method) names.set(String(methodId), method.name);
        }
        return names;
    }

    async getOrdersByIds(ctx: RequestContext, ids: string[]): Promise<Order[]> {
        const orders: Order[] = [];
        for (const id of ids) {
            const order = await this.orderService.findOne(ctx, id, RELATIONS);
            if (order) orders.push(order);
        }
        return orders;
    }

    /**
     * Todos los pedidos pagados que aún no han salido (ORDER_STATES_TO_PREPARE), sea
     * cual sea el día en que se hicieron, del más antiguo al más nuevo. Antes la hoja
     * solo enseñaba los pedidos empezados ese día: tras un fin de semana o unos días
     * con el almacén cerrado, los anteriores no aparecían.
     */
    async getPendingOrders(ctx: RequestContext): Promise<Order[]> {
        // findAll() no traduce las relaciones anidadas como findOne()
        // (productVariant.name y shippingMethod.name llegan vacíos); ver
        // getOrdersByIds(), en lo que también se apoya InvoicingEventSubscriber por
        // el mismo motivo. Por eso findAll() solo se usa para obtener los IDs, sin
        // relaciones (barato), y luego cada pedido se vuelve a cargar con findOne().
        const ids: string[] = [];
        const take = 100;
        for (let skip = 0; ; skip += take) {
            const page = await this.orderService.findAll(ctx, {
                filter: { state: { in: [...ORDER_STATES_TO_PREPARE] } },
                // orderPlacedAt es cuándo se pagó; createdAt es cuándo se empezó el carrito.
                sort: { orderPlacedAt: SortOrder.ASC, createdAt: SortOrder.ASC },
                skip,
                take,
            });
            ids.push(...page.items.map(o => String(o.id)));
            if (page.items.length < take || ids.length >= page.totalItems) break;
        }
        return this.getOrdersByIds(ctx, ids);
    }

    /** Una etiqueta por pedido, cada una en su página; tamaño A4, cortar o doblar según haga falta. */
    renderShippingLabelsPage(orders: Order[]): string {
        const labels = orders
            .map(order => {
                const a = order.shippingAddress;
                return `
<section style="page-break-after: always; padding: 20mm; font-size: 22px; line-height: 1.5;">
  <div style="display:flex; align-items:center; justify-content:space-between; max-width: 142mm; margin-bottom: 24px;">
    <img src="${LOGO_DATA_URL}" alt="Iron Savage" style="height: 16mm; filter: grayscale(100%) contrast(1.4);">
    <div style="font-size: 14px; color: #666;">
      PEDIDO <strong style="font-size: 18px; color: #111;">${escapeHtml(order.code)}</strong>
    </div>
  </div>
  <div style="border: 3px solid #111; padding: 16mm; max-width: 110mm;">
    <div style="font-weight: 700; font-size: 26px; margin-bottom: 10px;">${escapeHtml(a?.fullName)}</div>
    ${a?.company ? `<div>${escapeHtml(a.company)}</div>` : ''}
    <div>${escapeHtml(a?.streetLine1)}</div>
    ${a?.streetLine2 ? `<div>${escapeHtml(a.streetLine2)}</div>` : ''}
    <div>${escapeHtml(a?.postalCode)} ${escapeHtml(a?.city)}</div>
    ${a?.province ? `<div>${escapeHtml(a.province)}</div>` : ''}
    <div style="font-weight: 600;">${escapeHtml(a?.country)}</div>
    ${a?.phoneNumber ? `<div style="margin-top: 12px; font-size: 18px;">Tel: ${escapeHtml(a.phoneNumber)}</div>` : ''}
  </div>
</section>`;
            })
            .join('');
        return htmlPage(
            orders.length === 1 ? `Etiqueta — ${orders[0].code}` : `Etiquetas (${orders.length})`,
            labels || '<p style="padding:20px">No se encontraron pedidos para las etiquetas solicitadas.</p>',
            true,
        );
    }

    /** Una sola hoja imprimible con todos los pedidos pendientes de enviar, el más antiguo primero. */
    renderPendingOrdersPage(orders: Order[], methodNames: Map<string, string>, now: Date): string {
        const rows = orders
            .map(order => {
                const a = order.shippingAddress;
                const methodId = order.shippingLines[0]?.shippingMethodId;
                const method = (methodId && methodNames.get(String(methodId))) || '—';
                const placedAt = order.orderPlacedAt ?? order.createdAt;
                const waiting = waitingLabel(placedAt, now);
                const lines = order.lines
                    .filter(line => line.quantity > 0)
                    .map(
                        line =>
                            `<div>${line.quantity} × ${escapeHtml(line.productVariant.name)} <span style="color:#666">(${escapeHtml(line.productVariant.sku)})</span></div>`,
                    )
                    .join('');
                const address = a
                    ? `${escapeHtml(a.fullName)}<br>${escapeHtml(a.streetLine1)}${a.streetLine2 ? ', ' + escapeHtml(a.streetLine2) : ''}<br>${escapeHtml(a.postalCode)} ${escapeHtml(a.city)}, ${escapeHtml(a.province)}<br>${escapeHtml(a.country)}${a.phoneNumber ? '<br>Tel: ' + escapeHtml(a.phoneNumber) : ''}`
                    : '—';
                return `
<tr style="break-inside: avoid; background-color: ${ORDER_STATE_COLORS[order.state] ?? 'transparent'};">
  <td style="padding:10px; border-bottom:1px solid #ddd; vertical-align:top; white-space:nowrap;">
    ${escapeHtml(formatDateTime(placedAt))}<br>
    <span style="font-weight:600; color:${waiting.late ? '#c0000d' : '#666'}">${escapeHtml(waiting.text)}</span>
  </td>
  <td style="padding:10px; border-bottom:1px solid #ddd; vertical-align:top;">
    <strong>${escapeHtml(order.code)}</strong><br>
    <span style="color:#666">${escapeHtml(order.customer?.firstName)} ${escapeHtml(order.customer?.lastName)}</span><br>
    <span style="font-size:12px; border:1px solid #999; border-radius:3px; padding:0 4px;">${escapeHtml(STATE_LABELS[order.state] ?? order.state)}</span>
  </td>
  <td style="padding:10px; border-bottom:1px solid #ddd; vertical-align:top;">${lines}</td>
  <td style="padding:10px; border-bottom:1px solid #ddd; vertical-align:top; font-size: 13px;">${address}</td>
  <td style="padding:10px; border-bottom:1px solid #ddd; vertical-align:top;">${escapeHtml(method)}</td>
</tr>`;
            })
            .join('');

        const count = `${orders.length} pedido${orders.length === 1 ? '' : 's'} pagado${orders.length === 1 ? '' : 's'} sin enviar`;
        // Botón de imprimir sin abrir el diálogo solo: primero se mira la hoja y luego se imprime.
        const body = `
<div class="no-print"><button onclick="window.print()">Imprimir</button></div>
<div style="padding: 10mm;">
  <h1 style="font-size: 20px; margin-bottom: 4px;">Pedidos pendientes de enviar</h1>
  <p style="color:#666; margin-top:0; margin-bottom: 16px;">${count} · hoja sacada el ${escapeHtml(formatDateTime(now))} · el más antiguo, primero</p>
  <p style="margin: 0 0 12px; font-size: 13px;">${['PaymentSettled', 'InPreparation', 'ReadyToShip']
      .map(s => `<span style="display:inline-block; padding:2px 8px; margin-right:6px; border-radius:3px; background:${ORDER_STATE_COLORS[s]};">${STATE_LABELS[s]}</span>`)
      .join('')}</p>
  <table style="width:100%; border-collapse: collapse; font-size: 14px; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
    <thead>
      <tr style="text-align:left; border-bottom: 2px solid #111;">
        <th style="padding:8px;">Pagado</th>
        <th style="padding:8px;">Pedido / Cliente</th>
        <th style="padding:8px;">Productos</th>
        <th style="padding:8px;">Dirección de envío</th>
        <th style="padding:8px;">Envío</th>
      </tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="5" style="padding:20px; text-align:center; color:#666;">No hay pedidos pendientes: todo lo pagado ya ha salido.</td></tr>'}</tbody>
  </table>
</div>`;

        return htmlPage('Pedidos pendientes de enviar', body, false);
    }
}
