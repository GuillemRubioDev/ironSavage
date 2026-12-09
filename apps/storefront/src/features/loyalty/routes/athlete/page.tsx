import type {Metadata} from 'next';
import {query} from '@/platform/vendure/api';
import {GetLoyaltyRedeemLimitQuery, GetMyAthleteRewardsQuery, GetMyLoyaltyQuery} from '@/features/loyalty/graphql';
import {getMyAthleteProfile} from '@/features/loyalty/athlete';
import {getLoyaltyProgramConfig} from '@/features/loyalty/program-config';
import {getActiveCustomer} from '@/features/account/customer';
import {Price} from '@/features/pricing/price';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import {Badge} from '@/components/ui/badge';
import {formatDate} from '@/platform/i18n/format';
import {Link, redirect} from '@/platform/i18n/navigation';
import {getRouteLocale} from '@/platform/i18n/server';
import {getTranslations} from 'next-intl/server';
import {Star, Trophy, ShoppingBag, Tag, Wallet} from 'lucide-react';

const HISTORY_PAGE_SIZE = 50;
const RECENT_MOVEMENTS = 10;
/** Pedido de ejemplo (en céntimos de productos) para explicar cuánto da cada código. */
const EXAMPLE_ORDER_CENTS = 5000;

type StatusKey = 'statusActive' | 'statusPartiallyReverted' | 'statusReverted';

const STATUS_KEYS: Record<string, StatusKey> = {
    ACTIVE: 'statusActive',
    PARTIALLY_REVERTED: 'statusPartiallyReverted',
    REVERTED: 'statusReverted',
};

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive'> = {
    ACTIVE: 'default',
    PARTIALLY_REVERTED: 'secondary',
    REVERTED: 'destructive',
};

type ReasonKey = 'reasonOrderCancelled' | 'reasonRefund' | 'reasonManual';

const REASON_KEYS: Record<string, ReasonKey> = {
    ORDER_CANCELLED: 'reasonOrderCancelled',
    REFUND: 'reasonRefund',
    MANUAL: 'reasonManual',
};

type MovementKey =
    | 'pointsTypeEarn'
    | 'pointsTypeSpend'
    | 'pointsTypeRefund'
    | 'pointsTypeAdjustment'
    | 'pointsTypeExpire'
    | 'pointsTypeAthleteReward'
    | 'pointsTypeAthleteRewardReversal';

const MOVEMENT_KEYS: Record<string, MovementKey> = {
    EARN: 'pointsTypeEarn',
    SPEND: 'pointsTypeSpend',
    REFUND: 'pointsTypeRefund',
    ADJUSTMENT: 'pointsTypeAdjustment',
    EXPIRE: 'pointsTypeExpire',
    ATHLETE_REWARD: 'pointsTypeAthleteReward',
    ATHLETE_REWARD_REVERSAL: 'pointsTypeAthleteRewardReversal',
};

/** Puntos que da un código por un pedido de `baseCents` en productos (misma regla que el servidor). */
function examplePoints(rewardType: string, rewardValue: number, baseCents: number, pointValueInCents: number): number {
    if (rewardType === 'FIXED_POINTS') return Math.floor(rewardValue);
    if (pointValueInCents <= 0) return 0;
    const rewardCents = Math.floor((baseCents * Math.round(rewardValue * 100)) / 10000);
    return Math.floor(rewardCents / pointValueInCents);
}

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getRouteLocale();
    const t = await getTranslations({locale, namespace: 'Loyalty.athlete'});
    return {
        title: t('pageTitle'),
    };
}

export default async function AthletePage() {
    const locale = await getRouteLocale();
    const customer = await getActiveCustomer();

    if (!customer) {
        return redirect({href: '/login', locale});
    }

    const profile = await getMyAthleteProfile();
    if (!profile) {
        // Los clientes normales no tienen sección de atleta: se les manda a sus puntos.
        return redirect({href: '/mi-cuenta/puntos', locale});
    }

    const [{data: rewardsData}, {data: loyaltyData}, config, limitResult] = await Promise.all([
        query(GetMyAthleteRewardsQuery, {options: {skip: 0, take: HISTORY_PAGE_SIZE}}, {useAuthToken: true}),
        query(GetMyLoyaltyQuery, {options: {skip: 0, take: RECENT_MOVEMENTS}}, {useAuthToken: true}),
        getLoyaltyProgramConfig().catch(() => null),
        query(GetLoyaltyRedeemLimitQuery, undefined, {useAuthToken: true}).catch(() => null),
    ]);
    const t = await getTranslations({locale, namespace: 'Loyalty.athlete'});
    const tLoyalty = await getTranslations({locale, namespace: 'Loyalty'});
    const tAccount = await getTranslations({locale, namespace: 'Account'});

    const balance = loyaltyData.loyaltyAccount?.balance ?? 0;
    const lifetimeSpent = loyaltyData.loyaltyAccount?.lifetimeSpent ?? 0;
    const movements = loyaltyData.loyaltyHistory.items;
    const totalMovements = loyaltyData.loyaltyHistory.totalItems;
    const rewards = rewardsData.myAthleteRewards.items;
    const pointValue = config?.pointValueInCents ?? 1;
    const minPoints = config?.minRedeemablePoints ?? 100;
    const limit = limitResult?.data.loyaltyRedeemLimit ?? null;
    // Sin tope fijo (lo normal en atletas) los puntos pagan hasta el total de los productos.
    const maxRedeem = limit ? limit.maxDiscountPerOrderCents : profile.maxRedeemPerOrder ?? null;
    const euros = (points: number) => <Price value={points * pointValue} currencyCode="EUR"/>;

    return (
        <div>
            <h1 className="text-5xl md:text-6xl mb-2">{t('title')}</h1>
            <p className="text-muted-foreground mb-6 max-w-2xl">{t('intro')}</p>

            {!profile.enabled && (
                <div className="border border-destructive/30 bg-destructive/5 rounded-lg p-4 mb-6 text-sm">
                    {t('disabledNotice')}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">{t('availablePoints')}</CardTitle>
                        <Star className="h-4 w-4 text-muted-foreground"/>
                    </CardHeader>
                    <CardContent>
                        <div className="font-display text-4xl font-black italic">{balance}</div>
                        <p className="text-xs text-muted-foreground mt-1">{t.rich('worth', {amount: () => euros(balance)})}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">{t('netRewardPoints')}</CardTitle>
                        <Trophy className="h-4 w-4 text-muted-foreground"/>
                    </CardHeader>
                    <CardContent>
                        <div className="font-display text-4xl font-black italic">{profile.netRewardPoints}</div>
                        {profile.revertedRewardPoints > 0 && (
                            <p className="text-xs text-muted-foreground mt-1">
                                {t('revertedHint', {reverted: profile.revertedRewardPoints})}
                            </p>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">{t('rewardedOrders')}</CardTitle>
                        <ShoppingBag className="h-4 w-4 text-muted-foreground"/>
                    </CardHeader>
                    <CardContent>
                        <div className="font-display text-4xl font-black italic">{profile.rewardedOrders}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">{t('spentPoints')}</CardTitle>
                        <Wallet className="h-4 w-4 text-muted-foreground"/>
                    </CardHeader>
                    <CardContent>
                        <div className="font-display text-4xl font-black italic">{lifetimeSpent}</div>
                        <p className="text-xs text-muted-foreground mt-1">{t.rich('worth', {amount: () => euros(lifetimeSpent)})}</p>
                    </CardContent>
                </Card>
            </div>

            <section className="mb-10">
                <h2 className="mb-4 text-3xl">{t('howTitle')}</h2>
                <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {(['howStep1', 'howStep2', 'howStep3', 'howStep4'] as const).map((key, index) => (
                        <li key={key} className="border rounded-xl p-4 bg-card">
                            <span className="font-display text-3xl font-black italic text-primary">{index + 1}</span>
                            <p className="font-semibold mt-1">{t(`${key}Title`)}</p>
                            <p className="text-sm text-muted-foreground mt-1">{t(`${key}Text`)}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="mb-10">
                <h2 className="mb-4 text-3xl">{t('myCodes')}</h2>
                {profile.codes.length === 0 ? (
                    <p className="text-muted-foreground">{t('noCodes')}</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {profile.codes.map((code) => {
                            const example = examplePoints(code.rewardType, code.rewardValue, EXAMPLE_ORDER_CENTS, pointValue);
                            return (
                                <div key={code.code} className="border rounded-xl p-4 bg-card">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="flex items-center gap-2 font-mono text-lg font-semibold">
                                            <Tag className="h-4 w-4 text-primary"/>
                                            {code.code}
                                        </span>
                                        <Badge variant={code.enabled ? 'default' : 'secondary'}>
                                            {code.enabled ? t('codeActive') : t('codeInactive')}
                                        </Badge>
                                    </div>
                                    <dl className="grid grid-cols-2 gap-2 text-sm">
                                        <dt className="text-muted-foreground">{t('customerDiscount')}</dt>
                                        <dd className="text-right font-medium">
                                            {code.discountType === 'FIXED_AMOUNT'
                                                ? <Price value={code.discountValue} currencyCode="EUR"/>
                                                : `${code.discountValue}%`}
                                        </dd>
                                        <dt className="text-muted-foreground">{t('yourReward')}</dt>
                                        <dd className="text-right font-medium">
                                            {code.rewardType === 'FIXED_POINTS'
                                                ? t('rewardFixed', {value: code.rewardValue})
                                                : t('rewardPercentage', {value: code.rewardValue})}
                                        </dd>
                                    </dl>
                                    <p className="text-xs text-muted-foreground mt-3 border-t pt-3">
                                        {code.rewardType === 'FIXED_POINTS'
                                            ? t.rich('exampleFixed', {points: example, amount: () => euros(example)})
                                            : t.rich('examplePercentage', {
                                                points: example,
                                                order: () => <Price value={EXAMPLE_ORDER_CENTS} currencyCode="EUR"/>,
                                                amount: () => euros(example),
                                            })}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="mb-10">
                <h2 className="mb-4 text-3xl">{t('spendTitle')}</h2>
                <div className="border rounded-xl p-4 bg-card">
                    <ul className="space-y-2 text-sm list-disc pl-5">
                        <li>{t.rich('spendValue', {amount: () => euros(100)})}</li>
                        <li>{t('spendWhere')}</li>
                        <li>
                            {maxRedeem === null
                                ? t('spendNoLimit')
                                : t.rich('spendLimit', {amount: () => <Price value={maxRedeem} currencyCode="EUR"/>})}
                        </li>
                        <li>{t('spendShipping')}</li>
                        <li>{t('spendMinimum', {min: minPoints})}</li>
                        <li>{t('spendNoExpiry')}</li>
                        <li>{t('spendNoCash')}</li>
                    </ul>
                    <Link href="/carrito" className="inline-block mt-4 text-sm font-semibold text-primary underline underline-offset-4">
                        {t('spendCta')}
                    </Link>
                </div>
            </section>

            <section className="mb-10">
                <h2 className="mb-2 text-3xl">{t('rewardsHistory')}</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">{t('rewardsHistoryIntro')}</p>
                {rewards.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-muted-foreground">{t('noRewards')}</p>
                    </div>
                ) : (
                    <>
                        {/* Móvil: diseño en tarjetas */}
                        <div className="md:hidden space-y-3">
                            {rewards.map((reward) => (
                                <div key={reward.id} className="border rounded-xl p-4 bg-card">
                                    <div className="flex items-center justify-between mb-2">
                                        <Badge variant={STATUS_VARIANTS[reward.status] ?? 'secondary'}>
                                            {t(STATUS_KEYS[reward.status] ?? 'statusActive')}
                                        </Badge>
                                        <span className="font-semibold text-primary">+{reward.points}</span>
                                    </div>
                                    <p className="text-sm">
                                        {t('order')} {reward.orderCode} · <Price value={reward.baseAmount} currencyCode={reward.currencyCode}/>
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {reward.code} · {reward.rewardType === 'FIXED_POINTS'
                                            ? t('rewardFixed', {value: reward.rewardValue})
                                            : t('rewardPercentage', {value: reward.rewardValue})} · {t.rich('worth', {amount: () => euros(reward.points)})}
                                    </p>
                                    {reward.reversals.map((reversal, index) => (
                                        <p key={index} className="text-xs text-destructive mt-1">
                                            −{reversal.points} · {t(REASON_KEYS[reversal.reason] ?? 'reasonManual')} · {formatDate(reversal.createdAt, 'short', locale)}
                                        </p>
                                    ))}
                                    <p className="text-xs text-muted-foreground mt-1">{formatDate(reward.createdAt, 'short', locale)}</p>
                                </div>
                            ))}
                        </div>

                        {/* Escritorio: diseño en tabla */}
                        <div className="hidden md:block border rounded-lg">
                            <Table>
                                <TableHeader className="bg-muted">
                                    <TableRow>
                                        <TableHead>{tAccount('date')}</TableHead>
                                        <TableHead>{t('order')}</TableHead>
                                        <TableHead>{t('code')}</TableHead>
                                        <TableHead className="text-right">{t('base')}</TableHead>
                                        <TableHead className="text-right">{t('rewardApplied')}</TableHead>
                                        <TableHead className="text-right">{t('points')}</TableHead>
                                        <TableHead>{t('status')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {rewards.map((reward) => (
                                        <TableRow key={reward.id} className="hover:bg-muted/50 align-top">
                                            <TableCell>{formatDate(reward.createdAt, 'short', locale)}</TableCell>
                                            <TableCell className="font-mono text-sm">{reward.orderCode}</TableCell>
                                            <TableCell className="font-mono text-sm">{reward.code}</TableCell>
                                            <TableCell className="text-right">
                                                <Price value={reward.baseAmount} currencyCode={reward.currencyCode}/>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {reward.rewardType === 'FIXED_POINTS'
                                                    ? t('rewardFixedShort', {value: reward.rewardValue})
                                                    : `${reward.rewardValue}%`}
                                            </TableCell>
                                            <TableCell className="text-right font-medium text-primary">
                                                +{reward.points}
                                                <span className="block text-xs font-normal text-muted-foreground">
                                                    {t.rich('worth', {amount: () => euros(reward.points)})}
                                                </span>
                                                {reward.reversals.map((reversal, index) => (
                                                    <span key={index} className="block text-xs font-normal text-destructive">
                                                        −{reversal.points} · {t(REASON_KEYS[reversal.reason] ?? 'reasonManual')} · {formatDate(reversal.createdAt, 'short', locale)}
                                                    </span>
                                                ))}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={STATUS_VARIANTS[reward.status] ?? 'secondary'}>
                                                    {t(STATUS_KEYS[reward.status] ?? 'statusActive')}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </>
                )}
            </section>

            <section className="mb-10">
                <h2 className="mb-2 text-3xl">{t('movementsTitle')}</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">{t('movementsIntro')}</p>
                {movements.length === 0 ? (
                    <p className="text-muted-foreground">{tLoyalty('noPointsHistory')}</p>
                ) : (
                    <ul className="divide-y border rounded-lg bg-card">
                        {movements.map((tx) => (
                            <li key={tx.id} className="flex items-center justify-between gap-4 p-3 text-sm">
                                <span className="flex flex-col">
                                    <span className="font-medium">{tLoyalty(MOVEMENT_KEYS[tx.type] ?? 'pointsTypeAdjustment')}</span>
                                    <span className="text-xs text-muted-foreground">{formatDate(tx.createdAt, 'short', locale)}</span>
                                </span>
                                <span className={`font-semibold ${tx.points >= 0 ? 'text-primary' : 'text-destructive'}`}>
                                    {tx.points >= 0 ? '+' : ''}{tx.points}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
                {totalMovements > movements.length && (
                    <Link href="/mi-cuenta/puntos" className="inline-block mt-3 text-sm font-semibold text-primary underline underline-offset-4">
                        {t('movementsAll')}
                    </Link>
                )}
            </section>

            <section>
                <h2 className="mb-4 text-3xl">{t('faqTitle')}</h2>
                <div className="space-y-2">
                    {(['faq1', 'faq2', 'faq3', 'faq4', 'faq5', 'faq6'] as const).map((key) => (
                        <details key={key} className="border rounded-lg bg-card p-4 group">
                            <summary className="cursor-pointer font-semibold list-none flex justify-between gap-4">
                                {t(`${key}Q`)}
                                <span aria-hidden="true" className="text-primary group-open:rotate-45 transition-transform">+</span>
                            </summary>
                            <p className="text-sm text-muted-foreground mt-2">{t(`${key}A`)}</p>
                        </details>
                    ))}
                </div>
            </section>
        </div>
    );
}
