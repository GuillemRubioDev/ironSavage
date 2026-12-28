/**
 * Datos legales reales de la empresa, usados en todas las páginas legales y en el
 * aviso básico de privacidad bajo el formulario de registro. Rellena cada valor UNA
 * vez aquí, con datos comprobados y nunca inventados, y el marcador resaltado
 * desaparece en todos los sitios donde se usa. `null` = aún desconocido.
 */
export const COMPANY: Record<CompanyField, string | null> = {
    /** Razón social (S.L., S.A.…) o nombre completo del titular si es autónomo. */
    legalName: 'IRON SAVAGE, S.L.',
    taxId: 'B88784046',
    // Sin piso ni puerta a petición de la empresa (es un domicilio particular). Pendiente de que el abogado
    // confirme que basta así para el art. 10 de la LSSI-CE.
    address: 'Passatge Caralt, 14, 08924 Santa Coloma de Gramenet (Barcelona)',
    /** Datos del Registro Mercantil (tomo, folio, hoja). No aplica a autónomos. */
    // Transcrito del Excel de la empresa. Falta confirmar que el registro es el de Barcelona (hoja «B»).
    registry: 'Registro Mercantil de Barcelona, IRUS 1000474863063, folio 1, hoja B-658167, inscripción 1.ª',
    contactEmail: 'soporte@ironsavagesuplements.com',
    /** Puede ser el mismo que contactEmail. */
    privacyEmail: 'info@ironsavagesuplements.com',
    phone: '+34 645 599 120',
    /** Nº RGSEAA / comunicación sanitaria de la actividad de complementos alimenticios, si aplica. */
    healthRegistry: null,
    /** Delegado de Protección de Datos, si se ha nombrado. */
    dpo: 'no se ha designado',
    hostingProvider: 'OVH SAS (OVHcloud), Francia (Unión Europea)',
    // Los correos automáticos de la tienda salen por Brevo desde el 28/12/2026 (OVH no abre los puertos de correo en
    // su Local Zone de Madrid); el correo de la empresa sigue en Google Workspace.
    emailProvider:
        'Sendinblue SAS (Brevo), Francia (Unión Europea), para los correos automáticos de la tienda, y Google Cloud EMEA Ltd. (Google Workspace), Irlanda (Unión Europea), para el correo de atención al cliente',
    carriers: 'GLS',
    returnsAddress: 'IRON SAVAGE – Carrer Vistalegre, 5, local 2, 08921 Santa Coloma de Gramenet (Barcelona)',
    // La empresa lo dejó en «Pendiente»: confirmar antes de abrir.
    deliveryTimes: '24–48 h laborables en la península y 3–5 días laborables en Baleares',
    /** Quién paga la devolución tras un desistimiento (normalmente el cliente, y debe indicarse). */
    returnCosts: 'a cargo del cliente, salvo que el producto sea defectuoso o no sea el que pediste',
    /** Sistema de resolución alternativa de conflictos / junta arbitral de consumo al que se adhiere la empresa, si lo hay. */
    adrEntity: 'la empresa no está adherida a ninguna',
};

export type CompanyField =
    | 'legalName' | 'taxId' | 'address' | 'registry' | 'contactEmail' | 'privacyEmail' | 'phone'
    | 'healthRegistry' | 'dpo' | 'hostingProvider' | 'emailProvider' | 'carriers' | 'returnsAddress'
    | 'deliveryTimes' | 'returnCosts' | 'adrEntity';

export const COMPANY_PLACEHOLDERS: Record<CompanyField, string> = {
    legalName: '[RAZÓN SOCIAL O NOMBRE DEL TITULAR]',
    taxId: '[NIF/CIF]',
    address: '[DOMICILIO SOCIAL COMPLETO]',
    registry: '[DATOS REGISTRALES — Registro Mercantil, tomo, folio, hoja]',
    contactEmail: '[EMAIL DE ATENCIÓN AL CLIENTE]',
    privacyEmail: '[EMAIL DE PROTECCIÓN DE DATOS]',
    phone: '[TELÉFONO DE CONTACTO]',
    healthRegistry: '[Nº DE REGISTRO SANITARIO (RGSEAA) O COMUNICACIÓN, SI PROCEDE]',
    dpo: '[DELEGADO DE PROTECCIÓN DE DATOS, SI SE HA DESIGNADO]',
    hostingProvider: '[PROVEEDOR DE HOSTING Y PAÍS]',
    emailProvider: '[PROVEEDOR DE ENVÍO DE EMAILS Y PAÍS]',
    carriers: '[EMPRESAS DE TRANSPORTE]',
    returnsAddress: '[DIRECCIÓN PARA DEVOLUCIONES]',
    deliveryTimes: '[PLAZOS DE ENTREGA]',
    returnCosts: '[QUIÉN ASUME EL COSTE DE LA DEVOLUCIÓN]',
    adrEntity: '[ENTIDAD DE RESOLUCIÓN ALTERNATIVA / JUNTA ARBITRAL DE CONSUMO A LA QUE SE ADHIERE, O INDICAR QUE NO SE ADHIERE]',
};

/** El valor real del campo, o su marcador entre corchetes mientras se desconoce. */
export function companyText(field: CompanyField): string {
    return COMPANY[field] ?? COMPANY_PLACEHOLDERS[field];
}
