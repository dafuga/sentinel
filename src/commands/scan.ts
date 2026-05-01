import type { Command } from 'commander';
import { appendLog, assertInitialized, readAudit, saveAudit } from '../lib/store.js';
import { scanRepository } from '../lib/scan.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface ScanOptions extends JsonOption {
	audit: string;
}

export function registerScanCommand(program: Command): void {
	program
		.command('scan')
		.description('run a light local scan to suggest security inspection paths')
		.requiredOption('--audit <id>', 'audit id')
		.option('--json', 'print machine-readable output')
		.action((options: ScanOptions) => runScan(program, options));
}

async function runScan(program: Command, options: ScanOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const audit = await readAudit(paths, options.audit);
	const scan = await scanRepository(paths.repoPath);
	audit.scanSummary = scan;
	audit.updatedAt = scan.createdAt;
	await saveAudit(paths, audit);
	await appendLog(paths, scanLog(audit.id, scan.suggestedPaths.length));
	await print(options, {
		message: `Recorded light scan for ${audit.id} with ${scan.suggestedPaths.length} suggested path(s)`,
		audit,
		scan
	});
}

function scanLog(auditId: string, suggestedPathCount: number): string {
	return [
		`## Light Scan ${auditId}`,
		'',
		'- This scan suggests manual inspection paths; it does not prove vulnerabilities.',
		`- Suggested paths: ${suggestedPathCount}`
	].join('\n');
}
