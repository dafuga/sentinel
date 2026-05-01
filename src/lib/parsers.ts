import type {
	AreaStatus,
	AuditStatus,
	CheckStatus,
	Confidence,
	EvidenceKind,
	FindingStatus,
	Severity
} from './types.js';

export function parseAuditStatus(value: string): AuditStatus {
	return parseEnum(value, ['active', 'complete', 'archived'], 'audit status');
}

export function parseAreaStatus(value: string): AreaStatus {
	return parseEnum(value, ['todo', 'reviewing', 'reviewed', 'not_applicable'], 'area status');
}

export function parseCheckStatus(value: string): CheckStatus {
	return parseEnum(
		value,
		['todo', 'reviewing', 'decided', 'blocked', 'not_applicable'],
		'check status'
	);
}

export function parseFindingStatus(value: string): FindingStatus {
	return parseEnum(
		value,
		['open', 'in_progress', 'fixed', 'accepted_risk', 'false_positive'],
		'finding status'
	);
}

export function parseSeverity(value: string): Severity {
	return parseEnum(value, ['info', 'low', 'medium', 'high', 'critical'], 'severity');
}

export function parseConfidence(value: string): Confidence {
	return parseEnum(value, ['low', 'medium', 'high'], 'confidence');
}

export function parseEvidenceKind(value: string): EvidenceKind {
	return parseEnum(value, ['file', 'command', 'screenshot', 'link', 'note'], 'evidence kind');
}

function parseEnum<T extends string>(value: string, allowed: T[], label: string): T {
	if ((allowed as string[]).includes(value)) return value as T;
	throw new Error(`Invalid ${label} "${value}". Expected one of: ${allowed.join(', ')}.`);
}
