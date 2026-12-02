/**
 * Tests that the preview stays a local development tool (D-184): it refuses to start in production, listens on the
 * local address only, lets only a codespace's own forwarded address use Next.js's live reload, and never reaches
 * production: the image's build never sees its folder or the dev container's, nothing in the apps' or packages'
 * source imports it, and its imports never reach Prisma, Redis or the server's environment settings.
 *
 * Spec: NFR-008
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { allowedDevOrigins } from '../devOrigins.mjs';
import { startPreview } from '../previewServer.mjs';
import { startRecordingPreview } from './previewHarness.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TOOL = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

/** Every file under a folder, as paths relative to the repository. */
const filesUnder = (folder) =>
  readdirSync(join(ROOT, folder), { recursive: true })
    .map((name) => join(folder, String(name)))
    .filter((path) => statSync(join(ROOT, path)).isFile());

/**
 * The module specifiers a source file loads when it runs. `import type` and `export type` are left out: TypeScript
 * erases them, so they load nothing.
 */
const importsOf = (file) =>
  [
    ...readFileSync(file, 'utf8').matchAll(
      /\b(?:import|export)(\s+type)?\s+[^'";]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm,
    ),
  ]
    .filter((match) => !match[1])
    .map((match) => match[2] ?? match[3] ?? match[4]);

/** Every file the tool's modules reach through relative imports, outside node_modules. */
function reachable() {
  const seen = new Set();
  const queue = readdirSync(TOOL, { recursive: true })
    .map((name) => join(TOOL, String(name)))
    .filter((path) => path.endsWith('.mjs') && !path.includes(`${join('web-preview', 'test')}`));
  const bare = new Set();
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of importsOf(file)) {
      if (!spec.startsWith('.')) {
        bare.add(spec);
        continue;
      }
      const target = resolve(dirname(file), spec).replace(/\.js$/, '.ts');
      queue.push(target);
    }
  }
  return { files: [...seen].map((file) => relative(ROOT, file)), bare: [...bare] };
}

const built = existsSync(join(ROOT, 'apps/web/.next/BUILD_ID'));
if (!built && process.env.CI === 'true') throw new Error('CI must run the built preview: build the web app');
const itBuilt = built ? it : it.skip;

/** A port nothing listens on. */
const freePort = () =>
  new Promise((resolve) => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

const savedEnv = process.env.NODE_ENV;
afterEach(() => {
  process.env.NODE_ENV = savedEnv;
});

describe('[NFR-008] the preview stays a local development tool', () => {
  it('[NFR-008] refuses to start in production', async () => {
    // Arrange
    process.env.NODE_ENV = 'production';
    // Act and assert
    await expect(startPreview({ port: 0, pages: { dev: false, handle: async () => {} } })).rejects.toThrow(
      /production/,
    );
  });

  // WHY: the command starts a new Node with the TypeScript loader, which takes seconds on a busy runner.
  it('[NFR-008] the command refuses production before it loads Next.js', () => {
    // Act
    const run = spawnSync(process.execPath, ['--import', 'tsx', join(TOOL, 'cli.mjs')], {
      env: { ...process.env, NODE_ENV: 'production' },
      encoding: 'utf8',
      timeout: 60_000,
    });
    // Assert
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/does not start with NODE_ENV=production/);
  }, 60_000);

  // WHY: Next.js sets NODE_ENV=production itself when it loads a build; that is not a production start (D-192).
  itBuilt(
    '[NFR-008] the built preview starts as the command starts it, and a start that fails exits 1',
    async () => {
      // Arrange
      const port = await freePort();
      const env = { ...process.env, PREVIEW_PORT: String(port) };
      delete env.NODE_ENV;
      const args = ['--import', 'tsx', join(TOOL, 'cli.mjs'), '--built'];
      // Act
      const child = spawn(process.execPath, args, { env });
      let output = '';
      const started = await new Promise((resolve) => {
        const read = (chunk) => {
          output += chunk;
          if (output.includes(`http://localhost:${port}`)) resolve(true);
        };
        child.stdout.on('data', read);
        child.stderr.on('data', read);
        child.on('exit', () => resolve(false));
      });
      // Assert
      try {
        expect(started, output).toBe(true);
        expect((await fetch(`http://127.0.0.1:${port}/__preview`)).status).toBe(200);
        // WHY: a second preview on the same port cannot listen; the command must say so by its exit code.
        const second = spawnSync(process.execPath, args, { env, encoding: 'utf8', timeout: 90_000 });
        expect(second.status).toBe(1);
      } finally {
        child.kill('SIGTERM');
      }
    },
    180_000,
  );

  it('[NFR-008] listens on the local address only', async () => {
    // Act
    const preview = await startRecordingPreview();
    await preview.close();
    // Assert
    expect(preview.address).toBe('127.0.0.1');
  });

  it('[NFR-008] lets only the codespace’s own forwarded address use the live reload', () => {
    // Act
    const inCodespace = allowedDevOrigins(
      { CODESPACE_NAME: 'fluffy-pancake', GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'app.github.dev' },
      3000,
    );
    const elsewhere = allowedDevOrigins({}, 3000);
    // Assert
    expect(inCodespace).toEqual(['fluffy-pancake-3000.app.github.dev']);
    expect(elsewhere).toEqual([]);
  });
});

describe('[NFR-008] the preview never reaches production', () => {
  it('[NFR-008] the image’s build never sees the tool or the dev container', () => {
    // Act
    const ignore = read('deploy/Dockerfile.dockerignore')
      .split('\n')
      .map((line) => line.trim());
    // Assert
    expect(ignore).toContain('tools');
    expect(ignore).toContain('.devcontainer');
    expect(ignore.filter((line) => line.startsWith('!') && line.includes('web-preview'))).toEqual([]);
    expect(read('deploy/Dockerfile')).not.toContain('web-preview');
  });

  it('[NFR-008] nothing in the apps’ or packages’ source imports it', () => {
    // Act
    const sources = ['apps/web/src', 'apps/server/src', 'packages']
      .flatMap(filesUnder)
      .filter(
        (path) => /\.(m?[jt]sx?)$/.test(path) && !path.includes('node_modules') && !/\/test\//.test(path),
      );
    // Assert
    expect(sources.filter((path) => read(path).includes('web-preview'))).toEqual([]);
  });

  it('[NFR-008] its imports never reach Prisma, Redis or the server’s environment settings', () => {
    // Act
    const { files, bare } = reachable();
    // Assert
    expect(files.filter((file) => /config[/\\]env\.ts$|prisma|redis/i.test(file))).toEqual([]);
    expect(bare.filter((spec) => /prisma|ioredis|redis/.test(spec))).toEqual([]);
  });
});
