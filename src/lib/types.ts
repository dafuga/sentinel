export type AuditStatus = 'active' | 'complete' | 'archived';
export type AreaStatus = 'todo' | 'reviewing' | 'reviewed' | 'not_applicable';
export type CheckStatus = 'todo' | 'reviewing' | 'decided' | 'blocked' | 'not_applicable';
export type FindingStatus = 'open' | 'in_progress' | 'fixed' | 'accepted_risk' | 'false_positive';
export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical';
export type Confidence = 'low' | 'medium' | 'high';
export type EvidenceKind = 'file' | 'command' | 'screenshot' | 'link' | 'note';

export interface SentinelConfig {
	version: 1;
	createdAt: string;
	repoPath: string;
}

export interface Audit {
	id: string;
	createdAt: string;
	updatedAt: string;
	title: string;
	target: string;
	context: string;
	scope: string;
	constraints: string;
	status: AuditStatus;
	scanSummary?: ScanSummary;
}

export interface ScanSummary {
	createdAt: string;
	manifests: string[];
	routes: string[];
	apiSurfaces: string[];
	envFiles: string[];
	lockfiles: string[];
	ciConfig: string[];
	deployConfig: string[];
	securityKeywords: SecurityKeywordHit[];
	suggestedPaths: string[];
	notes: string[];
}

export interface SecurityKeywordHit {
	path: string;
	keywords: string[];
}

export interface Area {
	id: string;
	auditId: string;
	createdAt: string;
	updatedAt: string;
	key: string;
	title: string;
	reference: string;
	why: string;
	status: AreaStatus;
}

export interface Check {
	id: string;
	auditId: string;
	areaId: string;
	createdAt: string;
	updatedAt: string;
	title: string;
	question: string;
	expectedEvidence: string;
	suggestedInspection: string[];
	status: CheckStatus;
	notes: string[];
	decision?: CheckDecision;
}

export interface CheckDecision {
	id: string;
	createdAt: string;
	decision: string;
	evidence: string;
	next: string;
}

export interface Finding {
	id: string;
	auditId: string;
	areaId?: string;
	checkId?: string;
	createdAt: string;
	updatedAt: string;
	title: string;
	severity: Severity;
	confidence: Confidence;
	status: FindingStatus;
	impact: string;
	reproduction: string;
	remediation: string;
	owner?: string;
	cwe?: string;
	owasp?: string;
	evidenceIds: string[];
	notes: string[];
}

export interface Evidence {
	id: string;
	auditId: string;
	findingId?: string;
	checkId?: string;
	createdAt: string;
	kind: EvidenceKind;
	title: string;
	summary: string;
	path?: string;
	command?: string;
	url?: string;
	output?: string;
}
