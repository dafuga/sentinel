import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAudit, execFailure, execJson, withTempRepo } from './cliTestHelpers.js';

test('commands fail with actionable messages before init', async () => {
	await withTempRepo('sentinel-uninit-', async (repo) => {
		const failure = await execFailure(['--repo', repo, 'audit', 'list']);
		assert.equal(failure.code, 1);
		assert.match(failure.stderr ?? '', /Run "sentinel init" first/);
	});
});

test('invalid status and severity values are rejected', async () => {
	await withTempRepo('sentinel-invalid-', async (repo) => {
		const { auditId } = await createAudit(repo);

		const statusFailure = await execFailure([
			'--repo',
			repo,
			'check',
			'list',
			'--audit',
			auditId,
			'--status',
			'half-done'
		]);
		assert.match(statusFailure.stderr ?? '', /Invalid check status "half-done"/);

		const severityFailure = await execFailure([
			'--repo',
			repo,
			'finding',
			'add',
			'--audit',
			auditId,
			'--title',
			'Bad severity',
			'--severity',
			'urgent',
			'--confidence',
			'high',
			'--impact',
			'Impact',
			'--reproduction',
			'Repro',
			'--remediation',
			'Fix'
		]);
		assert.match(severityFailure.stderr ?? '', /Invalid severity "urgent"/);
	});
});

test('missing records are reported clearly through the CLI', async () => {
	await withTempRepo('sentinel-missing-cli-', async (repo) => {
		await execJson(['--repo', repo, 'init', '--json']);
		const failure = await execFailure([
			'--repo',
			repo,
			'audit',
			'show',
			'--audit',
			'audit_missing'
		]);
		assert.equal(failure.code, 1);
		assert.match(failure.stderr ?? '', /Audit "audit_missing" was not found/);
	});
});
