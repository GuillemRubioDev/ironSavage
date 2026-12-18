import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { Order } from '@vendure/core';

import { orderExpiresAt } from './expiry';

@Resolver('Order')
export class OrderExpiryResolver {
    @ResolveField()
    expiresAt(@Parent() order: Order): Date | null {
        return orderExpiresAt(order);
    }
}
