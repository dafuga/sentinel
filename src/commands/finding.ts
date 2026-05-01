import type { Command } from 'commander';
import {
	appendLog,
	assertInitialized,
	createId,
	listFindings,
	readAudit,
	readFinding,
	saveFinding
} from '../lib/store.js';
import type { Finding, FindingStatus } from '../lib/types.js';
import { parseConfidence, parseFindingStatus, parseSeverity } from '../lib/parsers.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface FindingAddOptions extends JsonOption {
	area?: string;
	audit: string;
	check?: string;
	confidence: string;
	cwe?: string;
	impact: string;
	owasp?: string;
	owner?: string;
	remediation: string;
	reproduction: string;
	severity: string;
	title: string;
}

interface FindingListOptions extends JsonOption {
	audit: string;
	status?: string;
}

interface FindingShowOptions extends JsonOption {
	finding: string;
}

interface FindingUpdateOptions extends JsonOption {
	finding: string;
	note?: string;
	owner?: string;
	status?: string;
}

export function registerFindingCommands(program: Command): void {
	const finding = program.command('finding').description('manage security findings');
	registerFindingAdd(finding, program);
	registerFindingList(finding, program);
	registerFindingShow(finding, program);
	registerFindingUpdate(finding, program);
}

function registerFindingAdd(finding: Command, program: Command): void {
	finding
		.command('add')
		.description('record a vulnerability or security finding')
		.requiredOption('--audit <id>', 'audit id')
		.requiredOption('--title <title>', 'finding title')
		.requiredOption('--severity <severity>', 'info, low, medium, high, or critical')
		.requiredOption('--confidence <confidence>', 'low, medium, or high')
		.option('--area <id>', 'related area id')
		.option('--check <id>', 'related check id')
		.requiredOption('--impact <text>', 'security impact')
		.requiredOption('--reproduction <text>', 'reproduction or proof path')
		.requiredOption('--remediation <text>', 'recommended fix')
		.option('--owner <owner>', 'owner or team responsible for remediation')
		.option('--cwe <id>', 'optional CWE mapping')
		.option('--owasp <ref>', 'optional OWASP mapping')
		.option('--json', 'print machine-readable output')
		.action((options: FindingAddOptions) => addFinding(program, options));
}

function registerFindingList(finding: Command, program: Command): void {
	finding
		.command('list')
		.description('list findings for an audit')
		.requiredOption('--audit <id>', 'audit id')
		.option('--status <status>', 'open, in_progress, fixed, accepted_risk, or false_positive')
		.option('--json', 'print machine-readable output')
		.action((options: FindingListOptions) => listAuditFindings(program, options));
}

function registerFindingShow(finding: Command, program: Command): void {
	finding
		.command('show')
		.description('show a finding')
		.requiredOption('--finding <id>', 'finding id')
		.option('--json', 'print machine-readable output')
		.action((options: FindingShowOptions) => showFinding(program, options));
}

function registerFindingUpdate(finding: Command, program: Command): void {
	finding
		.command('update')
		.description('update a finding status, owner, or note')
		.requiredOption('--finding <id>', 'finding id')
		.option('--status <status>', 'open, in_progress, fixed, accepted_risk, or false_positive')
		.option('--owner <owner>', 'owner or team responsible for remediation')
		.option('--note <text>', 'note to append')
		.option('--json', 'print machine-readable output')
		.action((options: FindingUpdateOptions) => updateFinding(program, options));
}

async function addFinding(program: Command, options: FindingAddOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	await readAudit(paths, options.audit);
	const now = new Date().toISOString();
	const finding: Finding = {
		id: createId('finding', options.title),
		auditId: options.audit,
		areaId: options.area,
		checkId: options.check,
		createdAt: now,
		updatedAt: now,
		title: options.title,
		severity: parseSeverity(options.severity),
		confidence: parseConfidence(options.confidence),
		status: 'open',
		impact: options.impact,
		reproduction: options.reproduction,
		remediation: options.remediation,
		owner: options.owner,
		cwe: options.cwe,
		owasp: options.owasp,
		evidenceIds: [],
		notes: []
	};
	await saveFinding(paths, finding);
	await appendLog(paths, findingLog(finding));
	await print(options, { message: `Recorded finding ${finding.id}`, finding });
}

async function listAuditFindings(program: Command, options: FindingListOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	await readAudit(paths, options.audit);
	const status = options.status ? parseFindingStatus(options.status) : undefined;
	const findings = (await listFindings(paths)).filter(
		(finding) => finding.auditId === options.audit && matchesStatus(finding.status, status)
	);
	await print(options, { message: `Found ${findings.length} finding(s)`, findings });
}

async function showFinding(program: Command, options: FindingShowOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const finding = await readFinding(paths, options.finding);
	if (!options.json) {
		process.stdout.write(formatFindingShow(finding));
		return;
	}
	await print(options, { message: `Finding ${finding.id}: ${finding.title}`, finding });
}

async function updateFinding(program: Command, options: FindingUpdateOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const finding = await readFinding(paths, options.finding);
	if (options.status) finding.status = parseFindingStatus(options.status);
	if (options.owner) finding.owner = options.owner;
	if (options.note) finding.notes.push(options.note);
	finding.updatedAt = new Date().toISOString();
	await saveFinding(paths, finding);
	await appendLog(paths, findingUpdateLog(finding, options.note));
	await print(options, { message: `Updated finding ${finding.id}`, finding });
}

function matchesStatus(actual: FindingStatus, expected?: FindingStatus): boolean {
	return !expected || actual === expected;
}

function findingLog(finding: Finding): string {
	return [
		`## Finding ${finding.id}`,
		'',
		`- Title: ${finding.title}`,
		`- Severity: ${finding.severity}`,
		`- Confidence: ${finding.confidence}`,
		`- Impact: ${finding.impact}`,
		`- Reproduction: ${finding.reproduction}`,
		`- Remediation: ${finding.remediation}`
	].join('\n');
}

function findingUpdateLog(finding: Finding, note?: string): string {
	const lines = [`## Finding Update ${finding.id}`, '', `- Status: ${finding.status}`];
	if (finding.owner) lines.push(`- Owner: ${finding.owner}`);
	if (note) lines.push(`- Note: ${note}`);
	return lines.join('\n');
}

function formatFindingShow(finding: Finding): string {
	const lines = [
		`Finding ${finding.id}: ${finding.title}`,
		`Severity: ${finding.severity}`,
		`Confidence: ${finding.confidence}`,
		`Status: ${finding.status}`,
		`Impact: ${finding.impact}`,
		`Reproduction: ${finding.reproduction}`,
		`Remediation: ${finding.remediation}`
	];
	if (finding.owner) lines.push(`Owner: ${finding.owner}`);
	return `${lines.join('\n')}\n`;
}
