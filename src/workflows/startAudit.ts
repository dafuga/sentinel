import { auditCatalog } from '../templates/catalog.js';
import {
	appendLog,
	createId,
	saveArea,
	saveAudit,
	saveCheck,
	type SentinelPaths
} from '../lib/store.js';
import type { Area, Audit, Check } from '../lib/types.js';

export interface StartAuditInput {
	constraints: string;
	context: string;
	scope: string;
	target: string;
	title: string;
}

export interface StartAuditResult {
	audit: Audit;
	areas: Area[];
	checks: Check[];
}

export async function startGuidedAudit(
	paths: SentinelPaths,
	input: StartAuditInput
): Promise<StartAuditResult> {
	const audit = auditRecord(input);
	const seeded = seedCatalog(audit);
	await saveAudit(paths, audit);
	for (const area of seeded.areas) await saveArea(paths, area);
	for (const check of seeded.checks) await saveCheck(paths, check);
	await appendLog(paths, auditLog(audit, seeded.areas.length, seeded.checks.length));
	return { audit, areas: seeded.areas, checks: seeded.checks };
}

function auditRecord(input: StartAuditInput): Audit {
	const now = new Date().toISOString();
	return {
		id: createId('audit', input.title),
		createdAt: now,
		updatedAt: now,
		title: input.title,
		target: input.target,
		context: input.context,
		scope: input.scope,
		constraints: input.constraints,
		status: 'active'
	};
}

function seedCatalog(audit: Audit): { areas: Area[]; checks: Check[] } {
	const now = new Date().toISOString();
	const areas: Area[] = [];
	const checks: Check[] = [];
	for (const template of auditCatalog) {
		const area: Area = {
			id: createId('area', template.key),
			auditId: audit.id,
			createdAt: now,
			updatedAt: now,
			key: template.key,
			title: template.title,
			reference: template.reference,
			why: template.why,
			status: 'todo'
		};
		areas.push(area);
		for (const checkTemplate of template.checks) {
			checks.push({
				id: createId('check', `${template.key}-${checkTemplate.title}`),
				auditId: audit.id,
				areaId: area.id,
				createdAt: now,
				updatedAt: now,
				title: checkTemplate.title,
				question: checkTemplate.question,
				expectedEvidence: checkTemplate.expectedEvidence,
				suggestedInspection: checkTemplate.suggestedInspection,
				status: 'todo',
				notes: []
			});
		}
	}
	return { areas, checks };
}

function auditLog(audit: Audit, areaCount: number, checkCount: number): string {
	return [
		`## Audit ${audit.id}`,
		'',
		`- Title: ${audit.title}`,
		`- Target: ${audit.target}`,
		`- Scope: ${audit.scope}`,
		`- Context: ${audit.context}`,
		`- Constraints: ${audit.constraints}`,
		`- Seeded areas: ${areaCount}`,
		`- Seeded checks: ${checkCount}`
	].join('\n');
}
