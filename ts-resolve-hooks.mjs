/**
 * Extensionless imports, for node.
 *
 * The app's modules import each other the way Metro and TypeScript write it -
 * `./kv`, no extension - and node's type stripping only follows a specifier that
 * names the file. This hook fills that one gap for the test runner: a relative
 * specifier with no extension that resolves to a .ts file is resolved to it.
 *
 * It is a runner detail, not part of the app: nothing in mobile/ imports this.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function resolve(specifier, context, next) {
  if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && !/\.json$/.test(specifier)) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(fileURLToPath(candidate))) {
      return { url: candidate.href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}
