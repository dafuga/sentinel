import type { AreaTemplate } from './types.js';

export const coreAuditCatalog: AreaTemplate[] = ([] = [
	{
		key: 'access-control',
		title: 'Access Control and Authorization',
		reference: 'OWASP Top 10:2021 A01, OWASP API Security 2023 API1/API3/API5',
		why: 'Users should only access actions and data they are explicitly allowed to use.',
		checks: [
			{
				title: 'Object ownership checks',
				question:
					'Do every-object reads, writes, downloads, and deletes verify ownership or tenant membership?',
				expectedEvidence: 'Route, service, policy, or query evidence showing scoped access checks.',
				suggestedInspection: [
					'routes',
					'controllers',
					'api handlers',
					'policies',
					'database queries'
				]
			},
			{
				title: 'Role and permission boundaries',
				question:
					'Are privileged actions guarded by server-side role or permission checks, not just UI visibility?',
				expectedEvidence:
					'Server-side guards for admin, owner, billing, support, and staff actions.',
				suggestedInspection: ['middleware', 'guards', 'actions', 'server handlers', 'admin routes']
			}
		]
	},
	{
		key: 'authentication-session',
		title: 'Authentication and Session Handling',
		reference: 'OWASP Top 10:2021 A07',
		why: 'Authentication and session state should be hard to forge, replay, leak, or confuse.',
		checks: [
			{
				title: 'Session validation',
				question: 'Are sessions validated server-side on every protected request?',
				expectedEvidence:
					'Middleware or request handler evidence that authenticates protected routes.',
				suggestedInspection: ['hooks', 'middleware', 'cookies', 'session stores', 'auth utilities']
			},
			{
				title: 'Login and recovery abuse',
				question:
					'Are login, invite, password reset, and account recovery flows rate-limited and scoped?',
				expectedEvidence:
					'Rate limits, token expiry, single-use token checks, and audit logging evidence.',
				suggestedInspection: ['auth routes', 'email flows', 'token storage', 'rate limit config']
			}
		]
	},
	{
		key: 'tenant-data-isolation',
		title: 'User, Tenant, and Data Isolation',
		reference: 'OWASP API Security 2023 API1/API3',
		why: 'Multi-user and multi-tenant systems need consistent boundaries at every data access point.',
		checks: [
			{
				title: 'Tenant-scoped queries',
				question:
					'Do database queries include tenant, organization, or account scoping by default?',
				expectedEvidence:
					'Representative queries or repository methods showing tenant constraints.',
				suggestedInspection: ['models', 'repositories', 'ORM queries', 'SQL', 'RPC handlers']
			},
			{
				title: 'Cross-user exports and files',
				question:
					'Can exports, uploads, reports, or generated files leak data across users or tenants?',
				expectedEvidence:
					'Storage keys, download routes, and signed URL logic scoped to the requester.',
				suggestedInspection: ['uploads', 'downloads', 'exports', 'storage adapters', 'signed URLs']
			}
		]
	},
	{
		key: 'sensitive-data',
		title: 'Sensitive Data Exposure and Privacy',
		reference: 'OWASP Top 10:2021 A02/A04',
		why: 'Secrets, credentials, personal data, and business-sensitive data should be minimized and protected.',
		checks: [
			{
				title: 'Sensitive response fields',
				question:
					'Do API responses avoid exposing secrets, tokens, internal IDs, or unnecessary PII?',
				expectedEvidence:
					'Serializer, DTO, response schema, or test evidence for sensitive fields.',
				suggestedInspection: ['serializers', 'load functions', 'API responses', 'tests', 'schemas']
			},
			{
				title: 'Data retention and deletion',
				question: 'Are deletion, retention, backup, and export behaviors clear for sensitive data?',
				expectedEvidence:
					'Lifecycle rules, deletion handlers, retention config, or documented constraints.',
				suggestedInspection: ['delete flows', 'background jobs', 'backup config', 'privacy docs']
			}
		]
	},
	{
		key: 'input-validation',
		title: 'Input Validation and Injection',
		reference: 'OWASP Top 10:2021 A03',
		why: 'Untrusted input should be validated before it reaches interpreters, queries, shells, or templates.',
		checks: [
			{
				title: 'Request validation',
				question:
					'Are request bodies, query params, path params, and uploaded files validated server-side?',
				expectedEvidence:
					'Schemas, validators, parsing logic, and negative tests for invalid input.',
				suggestedInspection: ['route handlers', 'validators', 'schemas', 'upload handlers', 'tests']
			},
			{
				title: 'Interpreter boundaries',
				question:
					'Can user input reach SQL, shell commands, HTML, redirects, file paths, or template engines?',
				expectedEvidence:
					'Parameterized queries, allowlists, escaping, and path normalization evidence.',
				suggestedInspection: [
					'SQL',
					'exec/spawn calls',
					'HTML rendering',
					'redirects',
					'filesystem access'
				]
			}
		]
	},
	{
		key: 'business-logic',
		title: 'Business Logic Abuse',
		reference: 'OWASP API Security 2023 API6',
		why: 'Valid-looking requests can still violate workflow, payment, quota, inventory, or approval rules.',
		checks: [
			{
				title: 'Workflow order and replay',
				question:
					'Can users skip steps, replay actions, or perform state transitions out of order?',
				expectedEvidence:
					'State-machine checks, idempotency handling, and tests for invalid transitions.',
				suggestedInspection: [
					'actions',
					'mutations',
					'state transitions',
					'payments',
					'approval flows'
				]
			},
			{
				title: 'Limits and quotas',
				question: 'Are quotas, limits, balances, and usage counters enforced server-side?',
				expectedEvidence:
					'Server-side checks and tests for quota, rate, balance, or entitlement limits.',
				suggestedInspection: [
					'billing',
					'usage tracking',
					'entitlements',
					'quota checks',
					'rate limits'
				]
			}
		]
	}
]);
