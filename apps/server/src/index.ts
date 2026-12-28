import { bootstrap, runMigrations } from '@vendure/core';
import { config } from './vendure-config';

runMigrations(config)
    .then(() => bootstrap(config))
    .then(app => {
        // Express añade «X-Powered-By: Express» a cada respuesta: no sirve para nada y
        // le dice a quien busque fallos qué tecnología hay detrás. Se quita aquí porque
        // Vendure no tiene opción para ello.
        app.getHttpAdapter().getInstance().disable('x-powered-by');
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
