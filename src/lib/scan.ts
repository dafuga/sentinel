import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ScanSummary, SecurityKeywordHit } from './types.js';

const ignoredDirectories = new Set([
	'.git',
	'.sentinel',
	'node_modules',
	'dist',
	'build',
	'.svelte-kit',
	'.next',
	'coverage',
	'target'
]);

const manifestNames = new Set([
	'package.json',
	'deno.json',
	'bunfig.toml',
	'Cargo.toml',
	'go.mod',
	'pyproject.toml',
	'Gemfile',
	'composer.json'
]);

const lockfileNames = new Set([
	'package-lock.json',
	'bun.lockb',
	'bun.lock',
	'pnpm-lock.yaml',
	'yarn.lock',
	'Cargo.lock',
	'go.sum',
	'poetry.lock',
	'Gemfile.lock',
	'composer.lock'
]);

const ciNames = new Set(['.gitlab-ci.yml', 'circle.yml', 'Jenkinsfile']);
const deployNames = new Set([
	'Dockerfile',
	'docker-compose.yml',
	'wrangler.toml',
	'vercel.json',
	'netlify.toml',
	'fly.toml',
	'_headers'
]);

const routeMarkers = ['/routes/', '/controllers/', '/api/', '/pages/api/', '/app/api/', '/server/'];

const securityKeywords = [
	'auth',
	'authorize',
	'permission',
	'role',
	'tenant',
	'organization',
	'csrf',
	'cors',
	'cookie',
	'jwt',
	'password',
	'secret',
	'token',
	'webhook',
	'upload',
	'download',
	'admin'
];

const readableExtensions = new Set([
	'.js',
	'.ts',
	'.jsx',
	'.tsx',
	'.svelte',
	'.vue',
	'.json',
	'.toml',
	'.yaml',
	'.yml',
	'.env',
	'.md',
	'.rb',
	'.py',
	'.go',
	'.rs',
	'.php'
]);

export async function scanRepository(repoPath: string): Promise<ScanSummary> {
	const files = await walk(repoPath);
	const summary: ScanSummary = {
		createdAt: new Date().toISOString(),
		manifests: [],
		routes: [],
		apiSurfaces: [],
		envFiles: [],
		lockfiles: [],
		ciConfig: [],
		deployConfig: [],
		securityKeywords: [],
		suggestedPaths: [],
		notes: [
			'Light scan only. Review suggested paths manually before recording security conclusions.'
		]
	};

	for (const absolutePath of files) {
		const relativePath = normalizePath(path.relative(repoPath, absolutePath));
		const basename = path.basename(relativePath);
		classifyPath(summary, relativePath, basename);
		const hit = await keywordHit(absolutePath, relativePath);
		if (hit) summary.securityKeywords.push(hit);
	}

	summary.suggestedPaths = Array.from(
		new Set([
			...summary.routes.slice(0, 20),
			...summary.apiSurfaces.slice(0, 20),
			...summary.envFiles,
			...summary.deployConfig,
			...summary.securityKeywords.slice(0, 30).map((hit) => hit.path)
		])
	).sort();

	return summary;
}

function classifyPath(summary: ScanSummary, relativePath: string, basename: string): void {
	if (manifestNames.has(basename)) summary.manifests.push(relativePath);
	if (lockfileNames.has(basename)) summary.lockfiles.push(relativePath);
	if (basename.startsWith('.env') || relativePath.includes('/.env'))
		summary.envFiles.push(relativePath);
	if (relativePath.startsWith('.github/workflows/') || ciNames.has(basename)) {
		summary.ciConfig.push(relativePath);
	}
	if (deployNames.has(basename) || relativePath.includes('/Dockerfile')) {
		summary.deployConfig.push(relativePath);
	}
	if (routeMarkers.some((marker) => relativePath.includes(marker))) {
		summary.routes.push(relativePath);
	}
	if (
		relativePath.includes('/api/') ||
		relativePath.endsWith('+server.ts') ||
		relativePath.endsWith('+server.js') ||
		relativePath.includes('router') ||
		relativePath.includes('controller')
	) {
		summary.apiSurfaces.push(relativePath);
	}
}

async function keywordHit(
	absolutePath: string,
	relativePath: string
): Promise<SecurityKeywordHit | null> {
	if (
		!readableExtensions.has(path.extname(relativePath)) &&
		!path.basename(relativePath).startsWith('.env')
	) {
		return null;
	}
	try {
		const content = (await readFile(absolutePath, 'utf8')).toLowerCase();
		const keywords = securityKeywords.filter((keyword) => content.includes(keyword));
		return keywords.length > 0 ? { path: relativePath, keywords } : null;
	} catch {
		return null;
	}
}

async function walk(directory: string): Promise<string[]> {
	const entries = await readdir(directory, { withFileTypes: true });
	const files: string[] = [];
	for (const entry of entries) {
		if (ignoredDirectories.has(entry.name)) continue;
		const child = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await walk(child)));
		} else if (entry.isFile()) {
			files.push(child);
		}
	}
	return files;
}

function normalizePath(value: string): string {
	return value.split(path.sep).join('/');
}
