/**
 * Texto que el banco adquiriente (Redsys) exige que aparezca de forma explícita en la
 * web para dar de alta el TPV virtual. Va literal, tal como lo envió el banco: no
 * cambiar la redacción sin su visto bueno. Se muestra en «Términos y condiciones»
 * (apartado de pago) y en el «Aviso legal».
 */
export function CardSchemesNotice() {
    return (
        <blockquote
            id="compromiso-marcas-tarjetas"
            className="not-italic border-l-4 border-primary bg-muted/40 rounded-r-md px-4 py-3 my-4 print:bg-transparent"
        >
            <p>
                Este comerciante se compromete a no permitir ninguna transacción que sea ilegal, o se considere por
                las marcas de tarjetas de crédito o el banco adquiriente, que pueda o tenga el potencial de dañar la
                buena voluntad de los mismos o influir de manera negativa en ellos. Las siguientes actividades están
                prohibidas en virtud de los programas de las marcas de tarjetas: la venta u oferta de un producto o
                servicio que no sea de plena conformidad con todas las leyes aplicables al Comprador, Banco Emisor,
                Comerciante, Titular de la tarjeta, o tarjetas. Además, las siguientes actividades también están
                prohibidas explícitamente:
            </p>
            <ul>
                <li>Vender medicamentos.</li>
            </ul>
        </blockquote>
    );
}
