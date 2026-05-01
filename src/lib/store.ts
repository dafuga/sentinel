import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Area, Audit, Check, Evidence, Finding, SentinelConfig } from './types.js';

export interface SentinelPaths {
	repoPath: string;
	root: string;
	config: string;
	audits: string;
	areas: string;
	checks: string;
	findings: string;
	evidence: string;
	reports: string;
	log: string;
}

export function resolveRepoPath(repoPath?: string): string {
	return path.resolve(repoPath ?? process.cwd());
}

export function getPaths(repoPath?: string): SentinelPaths {
	const resolvedRepo = resolveRepoPath(repoPath);
	const root = path.join(resolvedRepo, '.sentinel');
	return {
		repoPath: resolvedRepo,
		root,
		config: path.join(root, 'config.json'),
		audits: path.join(root, 'audits'),
		areas: path.join(root, 'areas'),
		checks: path.join(root, 'checks'),
		findings: path.join(root, 'findings'),
		evidence: path.join(root, 'evidence'),
		reports: path.join(root, 'reports'),
		log: path.join(root, 'log.md')
	};
}

export async function initStore(repoPath?: string): Promise<SentinelConfig> {
	const paths = getPaths(repoPath);
	await mkdir(paths.audits, { recursive: true });
	await mkdir(paths.areas, { recursive: true });
	await mkdir(paths.checks, { recursive: true });
	await mkdir(paths.findings, { recursive: true });
	await mkdir(paths.evidence, { recursive: true });
	await mkdir(paths.reports, { recursive: true });

	const config: SentinelConfig = existsSync(paths.config)
		? await readJson<SentinelConfig>(paths.config)
		: {
				version: 1,
				createdAt: new Date().toISOString(),
				repoPath: paths.repoPath
			};

	await writeJson(paths.config, config);
	if (!existsSync(paths.log)) {
		await writeFile(paths.log, `# Sentinel Log\n\nInitialized ${config.createdAt}\n`, 'utf8');
	}

	return config;
}

export function assertInitialized(repoPath?: string): SentinelPaths {
	const paths = getPaths(repoPath);
	if (!existsSync(paths.config)) {
		throw new Error(`Sentinel is not initialized in ${paths.repoPath}. Run "sentinel init" first.`);
	}
	return paths;
}

export async function saveAudit(paths: SentinelPaths, audit: Audit): Promise<void> {
	await writeJson(path.join(paths.audits, `${audit.id}.json`), audit);
}

export async function readAudit(paths: SentinelPaths, id: string): Promise<Audit> {
	return readRecord(path.join(paths.audits, `${id}.json`), `Audit "${id}" was not found.`);
}

export async function listAudits(paths: SentinelPaths): Promise<Audit[]> {
	return listRecords<Audit>(paths.audits);
}

export async function saveArea(paths: SentinelPaths, area: Area): Promise<void> {
	await writeJson(path.join(paths.areas, `${area.id}.json`), area);
}

export async function readArea(paths: SentinelPaths, id: string): Promise<Area> {
	return readRecord(path.join(paths.areas, `${id}.json`), `Area "${id}" was not found.`);
}

export async function listAreas(paths: SentinelPaths): Promise<Area[]> {
	return listRecords<Area>(paths.areas);
}

export async function saveCheck(paths: SentinelPaths, check: Check): Promise<void> {
	await writeJson(path.join(paths.checks, `${check.id}.json`), check);
}

export async function readCheck(paths: SentinelPaths, id: string): Promise<Check> {
	return readRecord(path.join(paths.checks, `${id}.json`), `Check "${id}" was not found.`);
}

export async function listChecks(paths: SentinelPaths): Promise<Check[]> {
	return listRecords<Check>(paths.checks);
}

export async function saveFinding(paths: SentinelPaths, finding: Finding): Promise<void> {
	await writeJson(path.join(paths.findings, `${finding.id}.json`), finding);
}

export async function readFinding(paths: SentinelPaths, id: string): Promise<Finding> {
	return readRecord(path.join(paths.findings, `${id}.json`), `Finding "${id}" was not found.`);
}

export async function listFindings(paths: SentinelPaths): Promise<Finding[]> {
	return listRecords<Finding>(paths.findings);
}

export async function saveEvidence(paths: SentinelPaths, evidence: Evidence): Promise<void> {
	await writeJson(path.join(paths.evidence, `${evidence.id}.json`), evidence);
}

export async function readEvidence(paths: SentinelPaths, id: string): Promise<Evidence> {
	return readRecord(path.join(paths.evidence, `${id}.json`), `Evidence "${id}" was not found.`);
}

export async function listEvidence(paths: SentinelPaths): Promise<Evidence[]> {
	return listRecords<Evidence>(paths.evidence);
}

export async function saveReport(
	paths: SentinelPaths,
	auditId: string,
	content: string
): Promise<string> {
	const reportPath = path.join(paths.reports, `${auditId}.md`);
	await writeFile(reportPath, content, 'utf8');
	return reportPath;
}

export async function readLog(paths: SentinelPaths): Promise<string> {
	return readFile(paths.log, 'utf8');
}

export async function appendLog(paths: SentinelPaths, section: string): Promise<void> {
	const current = existsSync(paths.log) ? await readFile(paths.log, 'utf8') : '# Sentinel Log\n';
	const next = `${current.trimEnd()}\n\n${section.trimEnd()}\n`;
	await writeFile(paths.log, next, 'utf8');
}

export async function readJson<T>(filePath: string): Promise<T> {
	return JSON.parse(await readFile(filePath, 'utf8')) as T;
}

export async function writeJson(filePath: string, value: unknown): Promise<void> {
	await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function readRecord<T>(filePath: string, missingMessage: string): Promise<T> {
	try {
		return await readJson<T>(filePath);
	} catch (error) {
		if (isNotFoundError(error)) {
			throw new Error(missingMessage);
		}
		throw error;
	}
}

async function listRecords<T extends { createdAt: string; id: string }>(
	directory: string
): Promise<T[]> {
	try {
		const files = (await readdir(directory)).filter((file) => file.endsWith('.json')).sort();
		const records = await Promise.all(files.map((file) => readJson<T>(path.join(directory, file))));
		return records.sort(
			(a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
		);
	} catch (error) {
		if (isNotFoundError(error)) return [];
		throw error;
	}
}

function isNotFoundError(error: unknown): error is NodeJS.ErrnoException {
	return error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT';
}

export function createId(prefix: string, title?: string): string {
	const now = new Date();
	const stamp = now
		.toISOString()
		.replace(/[-:]/g, '')
		.replace(/\.(\d{3})Z$/, '_$1')
		.replace('T', '_');
	const slug = title
		? title
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, '_')
				.replace(/^_+|_+$/g, '')
				.slice(0, 48)
		: Math.random().toString(36).slice(2, 10);
	const entropy = Math.random().toString(36).slice(2, 8);
	return `${prefix}_${stamp}${slug ? `_${slug}` : ''}_${entropy}`;
}
