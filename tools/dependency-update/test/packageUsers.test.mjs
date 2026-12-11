/**
 * Tests how the apply command finds the repository's own files that import a package (D-215): sources and tests
 * apart, the real users of a package found, a name that is only the start of another package's name never
 * matching, and this tool's own test folder left out (D-217).
 *
 * Spec: NFR-009
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { importsPackage, packageUsers } from '../packageUsers.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/** A temporary repository with the given files. */
function fakeRepository(files) {
  const root = mkdtempSync(join(tmpdir(), 'package-users-'));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

describe('[NFR-009] the files that import a package', () => {
  it('[NFR-009] the real users of @fastify/busboy are found in apps/server/src, and a file that names it only in a comment is not one', () => {
    // Act
    const users = packageUsers(ROOT, '@fastify/busboy');
    // Assert
    expect(users.sources).toContain('apps/server/src/http/multipartUpload.ts');
    expect(users.sources).toContain('apps/server/src/http/multipartTextField.ts');
    expect(users.sources.every((file) => !file.includes('/test/'))).toBe(true);
    // WHY: this test names the package in its header comment only
    expect(users.tests).not.toContain('apps/server/test/http/multipartUploadCutOff.test.ts');
  });

  it('[NFR-009] a name that is only the start of another package’s name matches no file', () => {
    // Act
    const root = fakeRepository({
      'apps/web/src/a.ts': "import { useTranslations } from 'next-intl';\n",
      'apps/web/src/b.ts': "import env from '@next/env';\nconst x = require('next-intl/server');\n",
      'apps/web/node_modules/c/index.js': "require('next');\n",
      'apps/web/.next/d.js': "require('next');\n",
    });
    // Assert
    expect(packageUsers(root, 'next')).toEqual({ sources: [], tests: [] });
  });

  it('[NFR-009] every form of import counts: from, a subpath, require, import() and a bare import', () => {
    // Act
    const users = [
      "import x from 'next';",
      'import { y } from "next/server";',
      "const z = require('next');",
      "const w = await import('next/navigation');",
      "import 'next/font';",
      "export { a } from 'next';",
    ];
    const others = ["from 'next-intl'", "from '@next/env'", "require('nextjs')", "'next' // a word"];
    // Assert
    for (const text of users) expect(importsPackage(text, 'next'), text).toBe(true);
    for (const text of others) expect(importsPackage(text, 'next'), text).toBe(false);
  });

  it('[NFR-009] a mock of the package and an import() with a template literal count, and keep the name boundary', () => {
    // Act
    const users = [
      "vi.mock('next');",
      "vi.mock('next/navigation', () => ({}));",
      'vi.doMock("next", () => ({}));',
      "jest.mock('next/server');",
      'const m = await import(`next/navigation`);',
      'const n = await import(`next`);',
    ];
    const others = [
      "vi.mock('next-intl');",
      'jest.mock("@next/env");',
      'import(`next-intl`);',
      'vi.mock(`nextjs`);',
    ];
    // Assert
    for (const text of users) expect(importsPackage(text, 'next'), text).toBe(true);
    for (const text of others) expect(importsPackage(text, 'next'), text).toBe(false);
  });

  it('[NFR-009] files under test, e2e or a11y folders, and .test. or .spec. files, are tests', () => {
    // Act
    const root = fakeRepository({
      'apps/server/src/x.ts': "import z from 'zod';\n",
      'apps/server/e2e/y.spec.ts': "import z from 'zod';\n",
      'tools/a/test/b.test.mjs': "import z from 'zod/v4';\n",
      'packages/p/src/c.test.ts': "import z from 'zod';\n",
      'apps/server/dist/x.js': "require('zod');\n",
      'apps/server/var/x.js': "require('zod');\n",
    });
    // Assert
    expect(packageUsers(root, 'zod')).toEqual({
      sources: ['apps/server/src/x.ts'],
      tests: ['apps/server/e2e/y.spec.ts', 'packages/p/src/c.test.ts', 'tools/a/test/b.test.mjs'],
    });
  });

  it("[NFR-009] the apply command's own test folder is left out; a test elsewhere and a source of the tool are kept", () => {
    // Act
    const root = fakeRepository({
      'tools/dependency-update/test/sample.test.mjs': 'const text = "import z from \'zod\';";\n',
      'tools/dependency-update/test/deeper/b.mjs': "import z from 'zod';\n",
      'tools/dependency-update/user.mjs': "import z from 'zod';\n",
      'tools/other/test/c.test.mjs': "import z from 'zod';\n",
    });
    // Assert
    expect(packageUsers(root, 'zod')).toEqual({
      sources: ['tools/dependency-update/user.mjs'],
      tests: ['tools/other/test/c.test.mjs'],
    });
  });
});
