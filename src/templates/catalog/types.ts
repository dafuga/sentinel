export interface AreaTemplate {
	key: string;
	title: string;
	reference: string;
	why: string;
	checks: CheckTemplate[];
}

export interface CheckTemplate {
	title: string;
	question: string;
	expectedEvidence: string;
	suggestedInspection: string[];
}
