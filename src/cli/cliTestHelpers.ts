import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const cliPath = new URL('../index.js', import.meta.url).pathname;

export interface CliFailure extends Error {
	code?: number | string | null;
	stdout?: string;
	stderr?: string;
}

export async function withTempRepo(
	prefix: string,
	callback: (repo: string) => Promise<void>
): Promise<void> {
	const repo = await mkdtemp(path.join(tmpdir(), prefix));
	try {
		await callback(repo);
	} finally {
		await rm(repo, { recursive: true, force: true });
	}
}

export async function execCli(args: string[]): Promise<{ stdout: string; stderr: string }> {
	return execFileAsync(process.execPath, [cliPath, ...args]);
}

export async function execJson<T = any>(args: string[]): Promise<T> {
	const result = await execCli(args);
	return JSON.parse(result.stdout) as T;
}

export async function execFailure(args: string[]): Promise<CliFailure> {
	const result = await execCli(args).catch((error: unknown) => error as CliFailure);
	if (result instanceof Error) return result;
	assert.fail(`Expected command to fail, but it succeeded with stdout:\n${result.stdout}`);
}

export async function readJsonFile<T>(filePath: string): Promise<T> {
	return JSON.parse(await readFile(filePath, 'utf8')) as T;
}

export async function writeFixture(
	repo: string,
	relativePath: string,
	content: string
): Promise<void> {
	const absolutePath = path.join(repo, relativePath);
	await mkdir(path.dirname(absolutePath), { recursive: true });
	await writeFile(absolutePath, content, 'utf8');
}

export async function createAudit(repo: string): Promise<{ auditId: string; checkId: string }> {
	await execJson(['--repo', repo, 'init', '--json']);
	const created = await execJson<any>([
		'--repo',
		repo,
		'audit',
		'start',
		'--title',
		'Customer portal review',
		'--target',
		'Customer Portal',
		'--context',
		'SvelteKit app with organization accounts',
		'--scope',
		'Routes, API handlers, and deployment config',
		'--constraints',
		'No invasive production testing',
		'--json'
	]);
	return { auditId: created.audit.id, checkId: created.checks[0].id };
}
