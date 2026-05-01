import type { Command } from 'commander';
import {
	appendLog,
	assertInitialized,
	createId,
	readAudit,
	readFinding,
	saveEvidence,
	saveFinding
} from '../lib/store.js';
import type { Evidence } from '../lib/types.js';
import { parseEvidenceKind } from '../lib/parsers.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface EvidenceAddOptions extends JsonOption {
	audit: string;
	check?: string;
	command?: string;
	finding?: string;
	kind: string;
	output?: string;
	path?: string;
	summary: string;
	title: string;
	url?: string;
}

export function registerEvidenceCommands(program: Command): void {
	const evidence = program.command('evidence').description('record security review evidence');
	registerEvidenceAdd(evidence, program);
}

function registerEvidenceAdd(evidence: Command, program: Command): void {
	evidence
		.command('add')
		.description('record evidence for a check or finding')
		.requiredOption('--audit <id>', 'audit id')
		.requiredOption('--kind <kind>', 'file, command, screenshot, link, or note')
		.requiredOption('--title <title>', 'evidence title')
		.requiredOption('--summary <summary>', 'short evidence summary')
		.option('--finding <id>', 'related finding id')
		.option('--check <id>', 'related check id')
		.option('--path <path>', 'related file path')
		.option('--command <command>', 'command that produced evidence')
		.option('--url <url>', 'related URL')
		.option('--output <text>', 'short output excerpt or summary')
		.option('--json', 'print machine-readable output')
		.action((options: EvidenceAddOptions) => addEvidence(program, options));
}

async function addEvidence(program: Command, options: EvidenceAddOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	await readAudit(paths, options.audit);
	const evidence: Evidence = {
		id: createId('evidence', options.title),
		auditId: options.audit,
		findingId: options.finding,
		checkId: options.check,
		createdAt: new Date().toISOString(),
		kind: parseEvidenceKind(options.kind),
		title: options.title,
		summary: options.summary,
		path: options.path,
		command: options.command,
		url: options.url,
		output: options.output
	};
	await saveEvidence(paths, evidence);
	if (options.finding) {
		const finding = await readFinding(paths, options.finding);
		if (!finding.evidenceIds.includes(evidence.id)) finding.evidenceIds.push(evidence.id);
		finding.updatedAt = evidence.createdAt;
		await saveFinding(paths, finding);
	}
	await appendLog(paths, evidenceLog(evidence));
	await print(options, { message: `Recorded evidence ${evidence.id}`, evidence });
}

function evidenceLog(evidence: Evidence): string {
	const lines = [
		`## Evidence ${evidence.id}`,
		'',
		`- Title: ${evidence.title}`,
		`- Kind: ${evidence.kind}`,
		`- Summary: ${evidence.summary}`
	];
	if (evidence.findingId) lines.push(`- Finding: ${evidence.findingId}`);
	if (evidence.checkId) lines.push(`- Check: ${evidence.checkId}`);
	if (evidence.path) lines.push(`- Path: ${evidence.path}`);
	if (evidence.command) lines.push(`- Command: ${evidence.command}`);
	if (evidence.url) lines.push(`- URL: ${evidence.url}`);
	return lines.join('\n');
}
