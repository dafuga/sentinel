import type { Command } from 'commander';
import { renderReport } from '../lib/report.js';
import {
	appendLog,
	assertInitialized,
	listAreas,
	listChecks,
	listEvidence,
	listFindings,
	readAudit,
	saveReport
} from '../lib/store.js';
import { getRepo, type JsonOption, print } from './shared.js';

interface ReportGenerateOptions extends JsonOption {
	audit: string;
}

export function registerReportCommands(program: Command): void {
	const report = program.command('report').description('generate security audit reports');
	registerReportGenerate(report, program);
}

function registerReportGenerate(report: Command, program: Command): void {
	report
		.command('generate')
		.description('generate a markdown report for an audit')
		.requiredOption('--audit <id>', 'audit id')
		.option('--json', 'print machine-readable output')
		.action((options: ReportGenerateOptions) => generateReport(program, options));
}

async function generateReport(program: Command, options: ReportGenerateOptions): Promise<void> {
	const paths = assertInitialized(getRepo(program));
	const audit = await readAudit(paths, options.audit);
	const areas = (await listAreas(paths)).filter((area) => area.auditId === audit.id);
	const checks = (await listChecks(paths)).filter((check) => check.auditId === audit.id);
	const findings = (await listFindings(paths)).filter((finding) => finding.auditId === audit.id);
	const evidence = (await listEvidence(paths)).filter((item) => item.auditId === audit.id);
	const content = renderReport({ audit, areas, checks, findings, evidence });
	const reportPath = await saveReport(paths, audit.id, content);
	await appendLog(paths, reportLog(audit.id, reportPath));
	await print(options, {
		message: `Generated report ${reportPath}`,
		reportPath,
		report: content
	});
}

function reportLog(auditId: string, reportPath: string): string {
	return [`## Report ${auditId}`, '', `- Path: ${reportPath}`].join('\n');
}
