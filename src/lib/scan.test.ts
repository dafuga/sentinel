import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scanRepository } from './scan.js';
import { withTempRepo, writeFixture } from '../cli/cliTestHelpers.js';

test('scanRepository classifies manifests, API surfaces, env files, and security keyword hits', async () => {
	await withTempRepo('sentinel-scan-', async (repo) => {
		await writeFixture(repo, 'package.json', '{"scripts":{"test":"node test.js"}}');
		await writeFixture(repo, 'package-lock.json', '{}');
		await writeFixture(repo, '.env.example', 'PUBLIC_URL=http://localhost');
		await writeFixture(
			repo,
			'src/routes/api/reports/[id]/+server.ts',
			'requireAuth(); checkRole();'
		);
		await writeFixture(repo, '.github/workflows/ci.yml', 'name: ci');
		await writeFixture(repo, 'wrangler.toml', 'name = "app"');

		const scan = await scanRepository(repo);
		assert.deepEqual(scan.manifests, ['package.json']);
		assert.deepEqual(scan.lockfiles, ['package-lock.json']);
		assert.deepEqual(scan.envFiles, ['.env.example']);
		assert.deepEqual(scan.ciConfig, ['.github/workflows/ci.yml']);
		assert.deepEqual(scan.deployConfig, ['wrangler.toml']);
		assert(scan.routes.includes('src/routes/api/reports/[id]/+server.ts'));
		assert(scan.apiSurfaces.includes('src/routes/api/reports/[id]/+server.ts'));
		assert(scan.securityKeywords.some((hit) => hit.path.includes('+server.ts')));
		assert(scan.suggestedPaths.includes('src/routes/api/reports/[id]/+server.ts'));
	});
});
