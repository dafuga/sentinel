import type { Command } from 'commander';
import { assertInitialized, listAreas, listAudits, listChecks, readAudit } from '../lib/store.js';
import type { Area, Audit, Check } from '../lib/types.js';
import { startGuidedAudit } from '../workflows/startAudit.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface AuditStartOptions extends JsonOption {
	constraints: string;
	context: string;
	scope: string;
	target: string;
	title: string;
}

interface AuditShowOptions extends JsonOption {
	audit: string;
}

export function registerAuditCommands(program: Command): void {
	const audit = program.command('audit').description('manage guided security audits');
	registerAuditStart(audit, program);
	registerAuditList(audit, program);
	registerAuditShow(audit, program);
}

function registerAuditStart(audit: Command, program: Command): void {
	audit
		.command('start')
		.description('start a guided security audit and seed review areas')
		.requiredOption('--title <title>', 'short audit title')
		.requiredOption('--target <target>', 'software or system being reviewed')
		.requiredOption('--context <context>', 'relevant product or repo context')
		.requiredOption('--scope <scope>', 'review scope')
		.requiredOption('--constraints <constraints>', 'review constraints')
		.option('--json', 'print machine-readable output')
		.action((options: AuditStartOptions) => startAudit(program, options));
}

function registerAuditList(audit: Command, program: Command): void {
	audit
		.command('list')
		.description('list guided security audits')
		.option('--json', 'print machine-readable output')
		.action((options: JsonOption) => listRecordedAudits(program, options));
}

function registerAuditShow(audit: Command, program: Command): void {
	audit
		.command('show')
		.description('show an audit summary')
		.requiredOption('--audit <id>', 'audit id')
		.option('--json', 'print machine-readable output')
		.action((options: AuditShowOptions) => showAudit(program, options));
}

async function startAudit(program: Command, options: AuditStartOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const seeded = await startGuidedAudit(paths, options);
	await print(options, {
		message: `Started audit ${seeded.audit.id} with ${seeded.areas.length} area(s) and ${seeded.checks.length} check(s)`,
		audit: seeded.audit,
		areas: seeded.areas,
		checks: seeded.checks
	});
}

async function listRecordedAudits(program: Command, options: JsonOption): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const audits = await listAudits(paths);
	await print(options, { message: `Found ${audits.length} audit(s)`, audits });
}

async function showAudit(program: Command, options: AuditShowOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const audit = await readAudit(paths, options.audit);
	const areas = (await listAreas(paths)).filter((area) => area.auditId === audit.id);
	const checks = (await listChecks(paths)).filter((check) => check.auditId === audit.id);
	if (!options.json) {
		process.stdout.write(formatAuditShow(audit, areas, checks));
		return;
	}
	await print(options, {
		message: `Audit ${audit.id}: ${audit.title}`,
		audit,
		areas,
		checks
	});
}

function formatAuditShow(audit: Audit, areas: Area[], checks: Check[]): string {
	const lines = [
		`Audit ${audit.id}: ${audit.title}`,
		`Target: ${audit.target}`,
		`Status: ${audit.status}`,
		`Scope: ${audit.scope}`,
		`Constraints: ${audit.constraints}`,
		`Areas: ${areas.length}`,
		`Checks: ${checks.length}`
	];
	if (audit.scanSummary) {
		lines.push(`Light scan: ${audit.scanSummary.suggestedPaths.length} suggested path(s)`);
	}
	return `${lines.join('\n')}\n`;
}
