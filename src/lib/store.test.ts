import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { createId, getPaths, initStore, readAudit } from './store.js';
import { withTempRepo } from '../cli/cliTestHelpers.js';

test('initStore creates Sentinel storage directories', async () => {
	await withTempRepo('sentinel-store-', async (repo) => {
		const config = await initStore(repo);
		const paths = getPaths(repo);
		assert.equal(config.version, 1);
		assert.equal(config.repoPath, repo);
		assert.deepEqual(await readdir(paths.audits), []);
		assert.deepEqual(await readdir(paths.areas), []);
		assert.deepEqual(await readdir(paths.checks), []);
		assert.deepEqual(await readdir(paths.findings), []);
		assert.deepEqual(await readdir(paths.evidence), []);
		assert.deepEqual(await readdir(paths.reports), []);
	});
});

test('createId uses stable prefixes and slugs', () => {
	assert.match(
		createId('audit', 'Customer Portal Review'),
		/^audit_\d{8}_\d{6}_\d{3}_customer_portal_review_[a-z0-9]+$/
	);
});

test('missing records produce actionable errors', async () => {
	await withTempRepo('sentinel-missing-', async (repo) => {
		await initStore(repo);
		await assert.rejects(
			readAudit(getPaths(repo), 'audit_missing'),
			/Audit "audit_missing" was not found/
		);
		assert.equal(path.basename(getPaths(repo).root), '.sentinel');
	});
});
