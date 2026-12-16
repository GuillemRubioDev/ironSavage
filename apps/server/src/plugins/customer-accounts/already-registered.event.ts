import { RequestContext, User, VendureEvent } from '@vendure/core';

/** Alguien ha intentado registrarse con el correo de una cuenta que ya está verificada. */
export class AlreadyRegisteredEvent extends VendureEvent {
    constructor(
        public ctx: RequestContext,
        public user: User,
    ) {
        super();
    }
}
