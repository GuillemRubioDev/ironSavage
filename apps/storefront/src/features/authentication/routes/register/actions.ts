'use server';

import {mutate, VendureHttpError} from '@/platform/vendure/api';
import {RegisterCustomerAccountMutation} from '@/features/authentication/graphql';
import {getActiveCustomer} from '@/features/account/customer';
import {redirect} from '@/platform/i18n/navigation';
import {getLocale, getTranslations} from 'next-intl/server';
import {serverErrorMessage} from '@/platform/vendure/server-error-message';

export async function registerAction(prevState: { error?: string } | undefined, formData: FormData) {
    const t = await getTranslations('Errors');
    const emailAddress = formData.get('emailAddress') as string;
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const phoneNumber = formData.get('phoneNumber') as string;
    const password = formData.get('password') as string;
    const termsAccepted = formData.get('termsAccepted') as string | null;
    const redirectTo = formData.get('redirectTo') as string | null;

    if (!emailAddress || !password) {
        return {error: t('emailPasswordRequired')};
    }
    if (!firstName) {
        return {error: t('firstNameRequired')};
    }
    // El navegador ya impide enviar sin marcar esto; esto es solo una red de seguridad
    // ante una petición construida a mano, saltándose el formulario.
    if (termsAccepted !== 'true') {
        return {error: t('termsRequired')};
    }
    // La página ya echa a quien tiene sesión; esto cubre la sesión abierta después, en otra pestaña.
    if (await getActiveCustomer()) {
        redirect({href: '/mi-cuenta', locale: await getLocale()});
    }

    let result;
    try {
        result = await mutate(RegisterCustomerAccountMutation, {
            input: {
                emailAddress,
                firstName: firstName || undefined,
                lastName: lastName || undefined,
                phoneNumber: phoneNumber || undefined,
                password,
            }
        });
    } catch (err) {
        if (err instanceof VendureHttpError && err.status === 429) {
            return {error: t('tooManyAttempts')};
        }
        throw err;
    }

    const registerResult = result.data.registerCustomerAccount;

    if (registerResult.__typename !== 'Success') {
        return {error: await serverErrorMessage(registerResult.errorCode)};
    }

    // Redirige a la página de verificación pendiente, conservando redirectTo si lo hay
    const verifyUrl = redirectTo
        ? `/verify-pending?redirectTo=${encodeURIComponent(redirectTo)}`
        : '/verify-pending';

    const locale = await getLocale();
    redirect({href: verifyUrl, locale});

}
