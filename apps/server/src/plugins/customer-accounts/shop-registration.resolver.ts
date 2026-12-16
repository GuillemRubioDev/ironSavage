import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { ErrorCode, MutationRegisterCustomerAccountArgs, RegisterCustomerAccountResult } from '@vendure/common/lib/generated-shop-types';
import {
    Allow,
    Ctx,
    CustomerService,
    EventBus,
    isGraphQlErrorResult,
    NativeAuthenticationMethod,
    Permission,
    RequestContext,
    Transaction,
    UserService,
} from '@vendure/core';

import { AlreadyRegisteredEvent } from './already-registered.event';

/**
 * Sustituye al `registerCustomerAccount` de Vendure en la Shop API. El registro es el
 * mismo; solo cambia qué pasa si el correo ya tiene una cuenta verificada: Vendure
 * responde «correcto» sin hacer nada (para no revelar quién es cliente) y la persona
 * se quedaba esperando un email que no llegaba nunca. Aquí se responde lo mismo, pero
 * el dueño del correo recibe un «ya tienes cuenta» (ver TransactionalEmailSubscriber).
 */
@Resolver()
export class ShopRegistrationResolver {
    constructor(
        private customerService: CustomerService,
        private userService: UserService,
        private eventBus: EventBus,
    ) {}

    @Transaction()
    @Mutation()
    @Allow(Permission.Public)
    async registerCustomerAccount(
        @Ctx() ctx: RequestContext,
        @Args() args: MutationRegisterCustomerAccountArgs,
    ): Promise<RegisterCustomerAccountResult> {
        const existing = await this.userService.getUserByEmailAddress(ctx, args.input.emailAddress);
        const alreadyRegistered =
            !!existing?.verified && existing.authenticationMethods.some(method => method instanceof NativeAuthenticationMethod);

        const result = await this.customerService.registerCustomerAccount(ctx, args.input as any);
        if (isGraphQlErrorResult(result) && (result as { errorCode: string }).errorCode !== ErrorCode.EMAIL_ADDRESS_CONFLICT_ERROR) {
            return result as RegisterCustomerAccountResult;
        }
        if (existing && alreadyRegistered) {
            await this.eventBus.publish(new AlreadyRegisteredEvent(ctx, existing));
        }
        return { success: true } as RegisterCustomerAccountResult;
    }
}
