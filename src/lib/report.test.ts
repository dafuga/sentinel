import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderReport } from './report.js';
import type { Area, Audit, Check, Finding } from './types.js';

test('renderReport summarizes scan inventory, checks, findings, and evidence', () => {
	const now = new Date().toISOString();
	const audit: Audit = {
		id: 'audit_test',
		createdAt: now,
		updatedAt: now,
		title: 'Portal review',
		target: 'Portal',
		context: 'Multi-tenant app',
		scope: 'API routes',
		constraints: 'Local only',
		status: 'active',
		scanSummary: {
			createdAt: now,
			manifests: ['package.json'],
			routes: ['src/routes/+page.svelte'],
			apiSurfaces: ['src/routes/api/+server.ts'],
			envFiles: ['.env.example'],
			lockfiles: ['package-lock.json'],
			ciConfig: [],
			deployConfig: ['wrangler.toml'],
			securityKeywords: [{ path: 'src/routes/api/+server.ts', keywords: ['auth'] }],
			suggestedPaths: ['src/routes/api/+server.ts'],
			notes: []
		}
	};
	const area: Area = {
		id: 'area_authz',
		auditId: audit.id,
		createdAt: now,
		updatedAt: now,
		key: 'access-control',
		title: 'Access Control',
		reference: 'OWASP',
		why: 'Boundaries matter',
		status: 'todo'
	};
	const check: Check = {
		id: 'check_authz',
		auditId: audit.id,
		areaId: area.id,
		createdAt: now,
		updatedAt: now,
		title: 'Object ownership',
		question: 'Are objects scoped?',
		expectedEvidence: 'Scoped query',
		suggestedInspection: ['routes'],
		status: 'decided',
		notes: [],
		decision: {
			id: 'dec_test',
			createdAt: now,
			decision: 'Missing owner check',
			evidence: 'Route only filters by id',
			next: 'Fix query'
		}
	};
	const finding: Finding = {
		id: 'finding_test',
		auditId: audit.id,
		areaId: area.id,
		checkId: check.id,
		createdAt: now,
		updatedAt: now,
		title: 'Report ownership bypass',
		severity: 'high',
		confidence: 'high',
		status: 'open',
		impact: 'Cross-tenant report access',
		reproduction: 'Request another report id',
		remediation: 'Scope query',
		evidenceIds: ['evidence_test'],
		notes: []
	};

	const report = renderReport({
		audit,
		areas: [area],
		checks: [check],
		findings: [finding],
		evidence: [
			{
				id: 'evidence_test',
				auditId: audit.id,
				findingId: finding.id,
				createdAt: now,
				kind: 'file',
				title: 'Route file',
				summary: 'Route lacks organization filter'
			}
		]
	});

	assert.match(report, /Sentinel Report: Portal review/);
	assert.match(report, /Suggested inspection paths/);
	assert.match(report, /Report ownership bypass/);
	assert.match(report, /Route lacks organization filter/);
});
