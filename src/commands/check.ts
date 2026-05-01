import type { Command } from 'commander';
import {
	appendLog,
	assertInitialized,
	createId,
	listChecks,
	readAudit,
	readCheck,
	saveCheck
} from '../lib/store.js';
import type { Check, CheckDecision, CheckStatus } from '../lib/types.js';
import { parseCheckStatus } from '../lib/parsers.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface CheckListOptions extends JsonOption {
	audit: string;
	status?: string;
}

interface CheckShowOptions extends JsonOption {
	check: string;
}

interface CheckUpdateOptions extends JsonOption {
	check: string;
	note?: string;
	status: string;
}

interface CheckDecideOptions extends JsonOption {
	check: string;
	decision: string;
	evidence: string;
	next: string;
}

export function registerCheckCommands(program: Command): void {
	const check = program.command('check').description('manage guided audit checks');
	registerCheckList(check, program);
	registerCheckShow(check, program);
	registerCheckUpdate(check, program);
	registerCheckDecide(check, program);
}

function registerCheckList(check: Command, program: Command): void {
	check
		.command('list')
		.description('list checks for an audit')
		.requiredOption('--audit <id>', 'audit id')
		.option('--status <status>', 'todo, reviewing, decided, blocked, or not_applicable')
		.option('--json', 'print machine-readable output')
		.action((options: CheckListOptions) => listAuditChecks(program, options));
}

function registerCheckShow(check: Command, program: Command): void {
	check
		.command('show')
		.description('show a guided check')
		.requiredOption('--check <id>', 'check id')
		.option('--json', 'print machine-readable output')
		.action((options: CheckShowOptions) => showCheck(program, options));
}

function registerCheckUpdate(check: Command, program: Command): void {
	check
		.command('update')
		.description('update a guided check status')
		.requiredOption('--check <id>', 'check id')
		.requiredOption('--status <status>', 'todo, reviewing, decided, blocked, or not_applicable')
		.option('--note <text>', 'optional note to append')
		.option('--json', 'print machine-readable output')
		.action((options: CheckUpdateOptions) => updateCheck(program, options));
}

function registerCheckDecide(check: Command, program: Command): void {
	check
		.command('decide')
		.description('record an evidence-backed check decision')
		.requiredOption('--check <id>', 'check id')
		.requiredOption('--decision <text>', 'decision reached')
		.requiredOption('--evidence <text>', 'evidence supporting the decision')
		.requiredOption('--next <text>', 'next step')
		.option('--json', 'print machine-readable output')
		.action((options: CheckDecideOptions) => decideCheck(program, options));
}

async function listAuditChecks(program: Command, options: CheckListOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	await readAudit(paths, options.audit);
	const status = options.status ? parseCheckStatus(options.status) : undefined;
	const checks = (await listChecks(paths)).filter(
		(check) => check.auditId === options.audit && matchesStatus(check.status, status)
	);
	await print(options, { message: `Found ${checks.length} check(s)`, checks });
}

async function showCheck(program: Command, options: CheckShowOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const check = await readCheck(paths, options.check);
	if (!options.json) {
		process.stdout.write(formatCheckShow(check));
		return;
	}
	await print(options, { message: `Check ${check.id}: ${check.title}`, check });
}

async function updateCheck(program: Command, options: CheckUpdateOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const check = await readCheck(paths, options.check);
	check.status = parseCheckStatus(options.status);
	check.updatedAt = new Date().toISOString();
	if (options.note) check.notes.push(options.note);
	await saveCheck(paths, check);
	await appendLog(paths, checkUpdateLog(check, options.note));
	await print(options, { message: `Updated check ${check.id}`, check });
}

async function decideCheck(program: Command, options: CheckDecideOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const check = await readCheck(paths, options.check);
	const decision = checkDecision(check.id, options);
	check.status = 'decided';
	check.updatedAt = decision.createdAt;
	check.decision = decision;
	await saveCheck(paths, check);
	await appendLog(paths, checkDecisionLog(check, decision));
	await print(options, { message: `Recorded decision ${decision.id}`, check, decision });
}

function matchesStatus(actual: CheckStatus, expected?: CheckStatus): boolean {
	return !expected || actual === expected;
}

function checkDecision(checkId: string, options: CheckDecideOptions): CheckDecision {
	return {
		id: createId('dec', checkId),
		createdAt: new Date().toISOString(),
		decision: options.decision,
		evidence: options.evidence,
		next: options.next
	};
}

function formatCheckShow(check: Check): string {
	const lines = [
		`Check ${check.id}: ${check.title}`,
		`Status: ${check.status}`,
		`Question: ${check.question}`,
		`Expected evidence: ${check.expectedEvidence}`,
		`Suggested inspection: ${check.suggestedInspection.join(', ')}`
	];
	if (check.decision) lines.push(`Decision: ${check.decision.decision}`);
	return `${lines.join('\n')}\n`;
}

function checkUpdateLog(check: Check, note?: string): string {
	const lines = [`## Check Update ${check.id}`, '', `- Status: ${check.status}`];
	if (note) lines.push(`- Note: ${note}`);
	return lines.join('\n');
}

function checkDecisionLog(check: Check, decision: CheckDecision): string {
	return [
		`## Check Decision ${decision.id}`,
		'',
		`- Check: ${check.id}`,
		`- Decision: ${decision.decision}`,
		`- Evidence: ${decision.evidence}`,
		`- Next: ${decision.next}`
	].join('\n');
}
