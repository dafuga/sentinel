import type { Area, Audit, Check, Evidence, Finding } from './types.js';

const severityRank = {
	critical: 0,
	high: 1,
	medium: 2,
	low: 3,
	info: 4
};

export function renderReport(input: {
	audit: Audit;
	areas: Area[];
	checks: Check[];
	findings: Finding[];
	evidence: Evidence[];
}): string {
	const { audit, areas, checks, findings, evidence } = input;
	const lines: string[] = [];
	lines.push(`# Sentinel Report: ${audit.title}`, '');
	lines.push(`- Target: ${audit.target}`);
	lines.push(`- Status: ${audit.status}`);
	lines.push(`- Created: ${audit.createdAt}`);
	lines.push(`- Updated: ${audit.updatedAt}`);
	lines.push(`- Scope: ${audit.scope}`);
	lines.push(`- Constraints: ${audit.constraints}`);
	lines.push('', '## Context', '', audit.context, '');
	addScanSummary(lines, audit);
	addCheckSummary(lines, areas, checks);
	addFindingSummary(lines, findings, evidence);
	lines.push('## Open Questions', '');
	const openChecks = checks.filter((check) =>
		['todo', 'reviewing', 'blocked'].includes(check.status)
	);
	if (openChecks.length === 0) {
		lines.push('- none', '');
	} else {
		for (const check of openChecks)
			lines.push(`- [${check.status}] ${check.title}: ${check.question}`);
		lines.push('');
	}
	return `${lines.join('\n').trimEnd()}\n`;
}

function addScanSummary(lines: string[], audit: Audit): void {
	lines.push('## Scan Inventory', '');
	if (!audit.scanSummary) {
		lines.push('- No light scan has been recorded yet.', '');
		return;
	}
	const scan = audit.scanSummary;
	lines.push(`- Manifests: ${scan.manifests.length}`);
	lines.push(`- Routes: ${scan.routes.length}`);
	lines.push(`- API surfaces: ${scan.apiSurfaces.length}`);
	lines.push(`- Env files: ${scan.envFiles.length}`);
	lines.push(`- Lockfiles: ${scan.lockfiles.length}`);
	lines.push(`- CI config: ${scan.ciConfig.length}`);
	lines.push(`- Deploy config: ${scan.deployConfig.length}`);
	lines.push(`- Keyword hits: ${scan.securityKeywords.length}`);
	if (scan.suggestedPaths.length > 0) {
		lines.push('', 'Suggested inspection paths:');
		for (const suggestedPath of scan.suggestedPaths.slice(0, 40)) lines.push(`- ${suggestedPath}`);
	}
	lines.push('');
}

function addCheckSummary(lines: string[], areas: Area[], checks: Check[]): void {
	lines.push('## Guided Checks', '');
	for (const area of areas) {
		const areaChecks = checks.filter((check) => check.areaId === area.id);
		const decided = areaChecks.filter((check) => check.status === 'decided').length;
		lines.push(`### ${area.title}`);
		lines.push('');
		lines.push(`- Status: ${area.status}`);
		lines.push(`- Reference: ${area.reference}`);
		lines.push(`- Progress: ${decided}/${areaChecks.length} decided`);
		for (const check of areaChecks) {
			lines.push(`- [${check.status}] ${check.title}`);
			if (check.decision) lines.push(`  Decision: ${check.decision.decision}`);
		}
		lines.push('');
	}
}

function addFindingSummary(lines: string[], findings: Finding[], evidence: Evidence[]): void {
	lines.push('## Findings', '');
	if (findings.length === 0) {
		lines.push('- none recorded', '');
		return;
	}
	const sorted = [...findings].sort(
		(a, b) =>
			severityRank[a.severity] - severityRank[b.severity] || a.createdAt.localeCompare(b.createdAt)
	);
	for (const finding of sorted) {
		const linkedEvidence = evidence.filter((item) => finding.evidenceIds.includes(item.id));
		lines.push(`### ${finding.title}`);
		lines.push('');
		lines.push(`- Severity: ${finding.severity}`);
		lines.push(`- Confidence: ${finding.confidence}`);
		lines.push(`- Status: ${finding.status}`);
		if (finding.owner) lines.push(`- Owner: ${finding.owner}`);
		if (finding.cwe) lines.push(`- CWE: ${finding.cwe}`);
		if (finding.owasp) lines.push(`- OWASP: ${finding.owasp}`);
		lines.push(`- Impact: ${finding.impact}`);
		lines.push(`- Reproduction: ${finding.reproduction}`);
		lines.push(`- Remediation: ${finding.remediation}`);
		if (linkedEvidence.length > 0) {
			lines.push('- Evidence:');
			for (const item of linkedEvidence) {
				lines.push(`  - ${item.title}: ${item.summary}`);
			}
		}
		lines.push('');
	}
}
