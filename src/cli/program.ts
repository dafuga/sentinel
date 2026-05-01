import { Command } from 'commander';
import { registerAreaCommands } from '../commands/area.js';
import { registerAuditCommands } from '../commands/audit.js';
import { registerCheckCommands } from '../commands/check.js';
import { registerEvidenceCommands } from '../commands/evidence.js';
import { registerFindingCommands } from '../commands/finding.js';
import { registerReportCommands } from '../commands/report.js';
import { registerScanCommand } from '../commands/scan.js';
import { getRepo, type JsonOption, print } from '../commands/shared.js';
import { initStore, readLog, assertInitialized } from '../lib/store.js';

export function createProgram(): Command {
	const program = new Command();
	configureProgram(program);
	registerInitCommand(program);
	registerAuditCommands(program);
	registerAreaCommands(program);
	registerCheckCommands(program);
	registerFindingCommands(program);
	registerEvidenceCommands(program);
	registerScanCommand(program);
	registerReportCommands(program);
	registerLogCommand(program);
	return program;
}

function configureProgram(program: Command): void {
	program
		.name('sentinel')
		.description('Guide local software vulnerability discovery and evidence-backed audits')
		.version('0.1.0')
		.option('--repo <path>', 'target repository path', process.cwd());
}

function registerInitCommand(program: Command): void {
	program
		.command('init')
		.description('initialize .sentinel storage in the target repository')
		.option('--json', 'print machine-readable output')
		.action((options: JsonOption) => initializeRepo(program, options));
}

function registerLogCommand(program: Command): void {
	program
		.command('log')
		.description('print the append-only Sentinel log')
		.action(() => printLog(program));
}

async function initializeRepo(program: Command, options: JsonOption): Promise<void> {
	const config = await initStore(getRepo(program));
	await print(options, {
		message: `Initialized Sentinel in ${config.repoPath}`,
		config
	});
}

async function printLog(program: Command): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	process.stdout.write(await readLog(paths));
}
