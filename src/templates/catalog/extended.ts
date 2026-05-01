import type { AreaTemplate } from './types.js';

export const extendedAuditCatalog: AreaTemplate[] = [
	{
		key: 'api-inventory',
		title: 'API Inventory and Endpoint Exposure',
		reference: 'OWASP API Security 2023 API9',
		why: 'Unknown, stale, or debug endpoints often bypass current security expectations.',
		checks: [
			{
				title: 'Endpoint inventory',
				question:
					'Is there an inventory of public, authenticated, admin, webhook, and internal endpoints?',
				expectedEvidence: 'Route list, generated inventory, or documented endpoint map.',
				suggestedInspection: [
					'routes',
					'controllers',
					'server handlers',
					'OpenAPI files',
					'RPC routers'
				]
			},
			{
				title: 'Debug and internal exposure',
				question: 'Are debug, test, preview, or internal endpoints unavailable in production?',
				expectedEvidence: 'Environment guards and deployment config for non-production endpoints.',
				suggestedInspection: [
					'debug routes',
					'feature flags',
					'environment checks',
					'deployment config'
				]
			}
		]
	},
	{
		key: 'third-party-apis',
		title: 'Third-Party and API Consumption',
		reference: 'OWASP API Security 2023 API10',
		why: 'External APIs can introduce trust, validation, availability, and credential risks.',
		checks: [
			{
				title: 'Outbound trust boundaries',
				question:
					'Are responses from external APIs validated before they drive security-sensitive behavior?',
				expectedEvidence: 'Response validation, timeout handling, retries, and fallback behavior.',
				suggestedInspection: [
					'API clients',
					'webhooks',
					'fetch calls',
					'queues',
					'integration adapters'
				]
			},
			{
				title: 'Webhook authenticity',
				question:
					'Are incoming webhooks authenticated, replay-protected, and scoped to the right account?',
				expectedEvidence:
					'Signature verification, timestamp/replay checks, and tenant mapping evidence.',
				suggestedInspection: ['webhook routes', 'signature utilities', 'event processors']
			}
		]
	},
	{
		key: 'supply-chain',
		title: 'Dependency and Supply-Chain Risk',
		reference: 'OWASP Top 10:2021 A06/A08',
		why: 'Dependencies, build scripts, and generated artifacts can carry vulnerable or unexpected behavior.',
		checks: [
			{
				title: 'Dependency posture',
				question: 'Are dependency versions, lockfiles, and known advisories reviewed?',
				expectedEvidence: 'Lockfile review, package audit output, or accepted risk notes.',
				suggestedInspection: ['package manifests', 'lockfiles', 'dependency audit output']
			},
			{
				title: 'Build and install scripts',
				question:
					'Do package scripts, codegen, and CI steps avoid unsafe arbitrary execution paths?',
				expectedEvidence:
					'Reviewed lifecycle scripts, CI commands, and generated-code trust boundaries.',
				suggestedInspection: ['package scripts', 'CI config', 'codegen config', 'postinstall hooks']
			}
		]
	},
	{
		key: 'secrets-crypto',
		title: 'Secrets, Crypto, and Key Handling',
		reference: 'OWASP Top 10:2021 A02/A07',
		why: 'Secrets and cryptographic operations need clear storage, rotation, and verification boundaries.',
		checks: [
			{
				title: 'Secret storage',
				question: 'Are secrets kept out of source, logs, client bundles, and generated artifacts?',
				expectedEvidence: 'Environment loading, secret manager usage, and ignored local env files.',
				suggestedInspection: [
					'env files',
					'client config',
					'logging',
					'build output',
					'secret references'
				]
			},
			{
				title: 'Token and signature verification',
				question:
					'Are tokens, JWTs, signatures, and encrypted payloads verified with safe algorithms?',
				expectedEvidence:
					'Verification code, algorithm allowlists, expiry checks, and key rotation notes.',
				suggestedInspection: ['JWT utilities', 'crypto calls', 'signed URLs', 'webhooks', 'cookies']
			}
		]
	},
	{
		key: 'security-config',
		title: 'Security Configuration and Deployment',
		reference: 'OWASP Top 10:2021 A05',
		why: 'Production security depends on headers, origins, cookies, permissions, and deployment defaults.',
		checks: [
			{
				title: 'Headers and browser policy',
				question:
					'Are CSP, CORS, HSTS, cookie flags, and frame/embed policies configured intentionally?',
				expectedEvidence: 'Server hooks, headers files, middleware, or deployment config evidence.',
				suggestedInspection: ['headers config', 'server hooks', 'middleware', 'deployment config']
			},
			{
				title: 'Environment separation',
				question: 'Can test, preview, staging, and production configuration be confused or mixed?',
				expectedEvidence:
					'Environment-specific config, secrets, resource names, and deploy checks.',
				suggestedInspection: ['env config', 'CI/CD', 'hosting config', 'database config']
			}
		]
	},
	{
		key: 'logging-monitoring',
		title: 'Logging, Monitoring, and Incident Visibility',
		reference: 'OWASP Top 10:2021 A09',
		why: 'Security issues need observable signals without leaking sensitive data into logs.',
		checks: [
			{
				title: 'Security event logging',
				question:
					'Are auth failures, authorization denials, admin actions, and data exports observable?',
				expectedEvidence:
					'Structured logs, audit trail records, alert rules, or monitoring dashboards.',
				suggestedInspection: [
					'logging utilities',
					'audit tables',
					'monitoring config',
					'admin actions'
				]
			},
			{
				title: 'Log data safety',
				question:
					'Do logs avoid leaking passwords, tokens, session IDs, secrets, and sensitive payloads?',
				expectedEvidence: 'Redaction utilities, logging tests, and reviewed error handling paths.',
				suggestedInspection: [
					'logger config',
					'error handlers',
					'request logging',
					'third-party logging'
				]
			}
		]
	}
];
