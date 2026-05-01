import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import {
	createAudit,
	execCli,
	execJson,
	readJsonFile,
	withTempRepo,
	writeFixture
} from './cliTestHelpers.js';
import type { Area, Audit, Check, Evidence, Finding, SentinelConfig } from '../lib/types.js';

test('CLI e2e flow records a guided security audit and report', async () => {
	await withTempRepo('sentinel-cli-', async (repo) => {
		const help = await execCli(['--help']);
		assert.match(help.stdout, /Guide local software vulnerability discovery/);

		const version = await execCli(['--version']);
		assert.equal(version.stdout.trim(), '0.1.0');

		const init = await execJson<{ config: SentinelConfig }>(['--repo', repo, 'init', '--json']);
		assert.equal(init.config.version, 1);
		assert.equal(init.config.repoPath, repo);
		assert.deepEqual(await readdir(path.join(repo, '.sentinel', 'audits')), []);
		assert.deepEqual(await readdir(path.join(repo, '.sentinel', 'findings')), []);

		const created = await execJson<{ audit: Audit; areas: Area[]; checks: Check[] }>([
			'--repo',
			repo,
			'audit',
			'start',
			'--title',
			'Customer portal review',
			'--target',
			'Customer Portal',
			'--context',
			'SvelteKit app with organization accounts',
			'--scope',
			'Routes, API handlers, and deployment config',
			'--constraints',
			'No invasive production testing',
			'--json'
		]);
		assert.match(created.audit.id, /^audit_/);
		assert.equal(created.audit.status, 'active');
		assert.equal(created.areas.length, 12);
		assert.equal(created.checks.length, 24);
		assert(created.areas.some((area) => area.title === 'Access Control and Authorization'));

		const savedAudit = await readJsonFile<Audit>(
			path.join(repo, '.sentinel', 'audits', `${created.audit.id}.json`)
		);
		assert.equal(savedAudit.target, 'Customer Portal');

		await writeFixture(
			repo,
			'src/routes/api/reports/[id]/+server.ts',
			'const token = cookies.get("session"); requireAuth(token);'
		);
		await writeFixture(repo, '.env.example', 'DATABASE_URL=');
		await writeFixture(repo, 'wrangler.toml', 'name = "customer-portal"');
		const scan = await execJson<{ audit: Audit }>([
			'--repo',
			repo,
			'scan',
			'--audit',
			created.audit.id,
			'--json'
		]);
		assert(scan.audit.scanSummary?.apiSurfaces.includes('src/routes/api/reports/[id]/+server.ts'));

		const areas = await execJson<{ areas: Area[] }>([
			'--repo',
			repo,
			'area',
			'list',
			'--audit',
			created.audit.id,
			'--json'
		]);
		assert.equal(areas.areas.length, 12);

		const checks = await execJson<{ checks: Check[] }>([
			'--repo',
			repo,
			'check',
			'list',
			'--audit',
			created.audit.id,
			'--status',
			'todo',
			'--json'
		]);
		assert.equal(checks.checks.length, 24);

		const decision = await execJson<{ check: Check }>([
			'--repo',
			repo,
			'check',
			'decide',
			'--check',
			checks.checks[0].id,
			'--decision',
			'Report downloads need tenant scoping',
			'--evidence',
			'The report route reads by id before organization filtering',
			'--next',
			'Scope the query to the authenticated organization',
			'--json'
		]);
		assert.equal(decision.check.status, 'decided');
		assert.equal(decision.check.decision?.decision, 'Report downloads need tenant scoping');

		const finding = await execJson<{ finding: Finding }>([
			'--repo',
			repo,
			'finding',
			'add',
			'--audit',
			created.audit.id,
			'--area',
			created.areas[0].id,
			'--check',
			checks.checks[0].id,
			'--title',
			'Report ownership bypass',
			'--severity',
			'high',
			'--confidence',
			'high',
			'--impact',
			'Users can download reports from another organization',
			'--reproduction',
			'Request a known report ID from a different organization',
			'--remediation',
			'Filter report lookup by authenticated organization ID',
			'--owner',
			'app team',
			'--owasp',
			'OWASP API1:2023',
			'--json'
		]);
		assert.equal(finding.finding.severity, 'high');
		assert.equal(finding.finding.status, 'open');

		const evidence = await execJson<{ evidence: Evidence }>([
			'--repo',
			repo,
			'evidence',
			'add',
			'--audit',
			created.audit.id,
			'--finding',
			finding.finding.id,
			'--kind',
			'file',
			'--title',
			'Unscoped report route',
			'--summary',
			'The handler validates session but does not filter by organization',
			'--path',
			'src/routes/api/reports/[id]/+server.ts',
			'--json'
		]);
		assert.match(evidence.evidence.id, /^evidence_/);

		const savedFinding = await readJsonFile<Finding>(
			path.join(repo, '.sentinel', 'findings', `${finding.finding.id}.json`)
		);
		assert.deepEqual(savedFinding.evidenceIds, [evidence.evidence.id]);

		const report = await execJson<{ reportPath: string; report: string }>([
			'--repo',
			repo,
			'report',
			'generate',
			'--audit',
			created.audit.id,
			'--json'
		]);
		assert.equal(
			report.reportPath,
			path.join(repo, '.sentinel', 'reports', `${created.audit.id}.md`)
		);
		assert.match(report.report, /Report ownership bypass/);
		assert.match(report.report, /Suggested inspection paths/);

		const printedLog = await execCli(['--repo', repo, 'log']);
		const log = await readFile(path.join(repo, '.sentinel', 'log.md'), 'utf8');
		assert.equal(printedLog.stdout, log);
		assert.match(log, /Customer portal review/);
		assert.match(log, /Report ownership bypass/);
	});
});

test('helper can create an audit for focused e2e tests', async () => {
	await withTempRepo('sentinel-helper-', async (repo) => {
		const audit = await createAudit(repo);
		assert.match(audit.auditId, /^audit_/);
		assert.match(audit.checkId, /^check_/);
	});
});
