import type { EmailConfig, RenderedEmail } from '../types';
import { escapeHtml, MUTED_COLOR, renderButton, renderEyebrow, renderLayout } from './layout';

/** Para quien intenta registrarse con un correo que ya tiene cuenta: la web no se lo dice (revelaría quién es cliente). */
export function renderAlreadyRegistered(config: EmailConfig, data: { customerName: string }): RenderedEmail {
    const bodyHtml = `
${renderEyebrow('Ya eres cliente')}
<p>Hola ${escapeHtml(data.customerName)},</p>
<p>Alguien ha intentado crear una cuenta en <strong>${escapeHtml(config.storeName)}</strong> con este correo, pero ya tienes una. No hace falta que te registres de nuevo:</p>
${renderButton(`${config.storefrontUrl}/login`, 'Iniciar sesión')}
<p>¿No recuerdas la contraseña? <a href="${config.storefrontUrl}/forgot-password">Recupérala aquí</a>.</p>
<p style="color:${MUTED_COLOR};font-size:13px;">Si no has sido tú, puedes ignorar este email: tu cuenta y tu contraseña no han cambiado.</p>`;
    return {
        subject: `Ya tienes una cuenta en ${config.storeName}`,
        html: renderLayout({ config, preheader: 'Inicia sesión o recupera tu contraseña', bodyHtml }),
    };
}
