/** Registers the extensionless-import hook above (see that file). */
import { register } from 'node:module';
register('./ts-resolve-hooks.mjs', import.meta.url);
