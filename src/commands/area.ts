import type { Command } from 'commander';
import { assertInitialized, listAreas, listChecks, readArea, readAudit } from '../lib/store.js';
import type { AreaStatus } from '../lib/types.js';
import { parseAreaStatus } from '../lib/parsers.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface AreaListOptions extends JsonOption {
	audit: string;
	status?: string;
}

interface AreaShowOptions extends JsonOption {
	area: string;
}

export function registerAreaCommands(program: Command): void {
	const area = program.command('area').description('inspect guided security areas');
	registerAreaList(area, program);
	registerAreaShow(area, program);
}

function registerAreaList(area: Command, program: Command): void {
	area
		.command('list')
		.description('list areas for an audit')
		.requiredOption('--audit <id>', 'audit id')
		.option('--status <status>', 'todo, reviewing, reviewed, or not_applicable')
		.option('--json', 'print machine-readable output')
		.action((options: AreaListOptions) => listAuditAreas(program, options));
}

function registerAreaShow(area: Command, program: Command): void {
	area
		.command('show')
		.description('show an area and its checks')
		.requiredOption('--area <id>', 'area id')
		.option('--json', 'print machine-readable output')
		.action((options: AreaShowOptions) => showArea(program, options));
}

async function listAuditAreas(program: Command, options: AreaListOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	await readAudit(paths, options.audit);
	const status = options.status ? parseAreaStatus(options.status) : undefined;
	const areas = (await listAreas(paths)).filter(
		(area) => area.auditId === options.audit && matchesStatus(area.status, status)
	);
	await print(options, { message: `Found ${areas.length} area(s)`, areas });
}

async function showArea(program: Command, options: AreaShowOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const area = await readArea(paths, options.area);
	const checks = (await listChecks(paths)).filter((check) => check.areaId === area.id);
	if (!options.json) {
		process.stdout.write(formatAreaShow(area.title, area.why, area.reference, checks.length));
		return;
	}
	await print(options, { message: `Area ${area.id}: ${area.title}`, area, checks });
}

function matchesStatus(actual: AreaStatus, expected?: AreaStatus): boolean {
	return !expected || actual === expected;
}

function formatAreaShow(title: string, why: string, reference: string, checkCount: number): string {
	return [`Area: ${title}`, `Reference: ${reference}`, `Why: ${why}`, `Checks: ${checkCount}`].join(
		'\n'
	);
}
