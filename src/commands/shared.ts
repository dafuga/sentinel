import type { Command } from 'commander';

export interface GlobalOptions {
	repo?: string;
}

export interface JsonOption {
	json?: boolean;
}

export function getRepo(program: Command): string | undefined {
	return program.opts<GlobalOptions>().repo;
}

export async function print(options: JsonOption, payload: Record<string, unknown>): Promise<void> {
	if (options.json) {
		process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
		return;
	}
	process.stdout.write(`${payload.message}\n`);
}
