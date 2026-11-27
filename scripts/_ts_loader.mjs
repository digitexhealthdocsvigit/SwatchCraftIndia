/**
 * Test-only ESM resolver.
 *
 * The serverless handlers import sibling modules with `.js` specifiers (required by the
 * Vercel/TypeScript build), but the source files are `.ts`. Node's type stripping does
 * not remap those specifiers, which is why the handler suites previously crashed with
 * ERR_MODULE_NOT_FOUND. This resolver maps a missing `./x.js` to `./x.ts` during tests.
 *
 * Usage: node --experimental-loader ./scripts/_ts_loader.mjs <test.js>
 */
import fs from 'node:fs';

export async function resolve(specifier, context, nextResolve) {
  const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
  if (isRelative && specifier.endsWith('.js') && context.parentURL?.startsWith('file:')) {
    const asJs = new URL(specifier, context.parentURL);
    if (!fs.existsSync(asJs)) {
      const asTs = new URL(`${specifier.slice(0, -3)}.ts`, context.parentURL);
      if (fs.existsSync(asTs)) {
        return { url: asTs.href, shortCircuit: true };
      }
    }
  }
  return nextResolve(specifier, context);
}
