'use client';

import {useTransition} from 'react';
import {Button} from '@/components/ui/button';
import {Minus, Plus, X, Loader2} from 'lucide-react';
import {toast} from 'sonner';
import {useTranslations} from 'next-intl';
import {useRouter} from '@/platform/i18n/navigation';
import {adjustQuantity, removeFromCart} from './actions';

interface QuantityControlProps {
    lineId: string;
    quantity: number;
    /** Para los nombres accesibles de los botones («Eliminar Whey Protein del carrito»). */
    productName: string;
    /** Lo máximo que se puede pedir de esta variante (lo que queda vendible, tope 99). */
    maxQuantity: number;
}

export function QuantityControl({lineId, quantity, productName, maxQuantity}: QuantityControlProps) {
    const t = useTranslations('Cart');
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleAdjust = (newQuantity: number) => {
        startTransition(async () => {
            const result = await adjustQuantity(lineId, newQuantity);
            if (!result.success) {
                toast.error(t('updateError'), {description: result.error});
            } else {
                router.refresh();
            }
        });
    };

    const handleRemove = () => {
        startTransition(async () => {
            const result = await removeFromCart(lineId);
            if (!result.success) {
                toast.error(t('removeError'), {description: result.error});
            } else {
                router.refresh();
            }
        });
    };

    return (
        <>
            <div className="flex items-center gap-1 border rounded-full bg-muted/50">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full transition-all duration-200 hover:bg-background"
                    disabled={quantity <= 1 || isPending}
                    onClick={() => handleAdjust(Math.max(1, quantity - 1))}
                    aria-label={t('decreaseQuantity', {name: productName})}
                >
                    <Minus className="h-4 w-4" aria-hidden="true"/>
                </Button>

                {/* Anuncia la nueva cantidad a los lectores de pantalla tras +/−. */}
                <span className="w-10 text-center font-semibold tabular-nums transition-all duration-200" aria-live="polite">
                    {isPending ? (
                        <Loader2 className="h-4 w-4 mx-auto animate-spin" aria-hidden="true"/>
                    ) : (
                        <>
                            <span className="sr-only">{t('quantityOf', {name: productName})}</span>
                            {quantity}
                        </>
                    )}
                </span>

                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full transition-all duration-200 hover:bg-background"
                    disabled={isPending || quantity >= maxQuantity}
                    onClick={() => handleAdjust(Math.min(maxQuantity, quantity + 1))}
                    aria-label={t('increaseQuantity', {name: productName})}
                >
                    <Plus className="h-4 w-4" aria-hidden="true"/>
                </Button>
            </div>

            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full text-destructive hover:text-destructive hover:bg-destructive/10 transition-colors duration-200"
                disabled={isPending}
                onClick={handleRemove}
                aria-label={t('removeItem', {name: productName})}
            >
                <X className="h-5 w-5" aria-hidden="true"/>
            </Button>
        </>
    );
}
