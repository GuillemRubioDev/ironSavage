import {query} from '@/platform/vendure/api';
import {getAuthToken} from '@/platform/vendure/auth-token';
import {GetLoyaltyRedeemLimitQuery, GetMyLoyaltyQuery} from '@/features/loyalty/graphql';
import {getLoyaltyProgramConfig} from '@/features/loyalty/program-config';
import type {RedemptionData} from '@/features/loyalty/redemption';

/**
 * Datos del canje de puntos del cliente con sesión (saldo, reglas y su límite propio:
 * los atletas no tienen tope fijo). null sin sesión o si algo falla: la página se pinta
 * igual, sin el canje. El que decide al canjear sigue siendo el servidor.
 */
export async function getRedemptionData(): Promise<RedemptionData | null> {
    const token = await getAuthToken();
    if (!token) return null;
    const [loyalty, redeemLimit, config] = await Promise.all([
        query(GetMyLoyaltyQuery, {options: {skip: 0, take: 0}}, {useAuthToken: true}).catch(() => null),
        query(GetLoyaltyRedeemLimitQuery, undefined, {useAuthToken: true}).catch(() => null),
        getLoyaltyProgramConfig().catch(() => null),
    ]);
    const account = loyalty?.data.loyaltyAccount;
    if (!account || !config) return null;
    const limit = redeemLimit?.data.loyaltyRedeemLimit ?? null;
    return {
        balance: account.balance,
        minPoints: config.minRedeemablePoints,
        pointValueInCents: config.pointValueInCents,
        maxDiscountPerOrderCents: limit ? limit.maxDiscountPerOrderCents ?? null : config.maxDiscountPerOrderCents,
        productsOnly: limit?.productsOnly ?? false,
    };
}
