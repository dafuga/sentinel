import { coreAuditCatalog } from './catalog/core.js';
import { extendedAuditCatalog } from './catalog/extended.js';
import type { AreaTemplate } from './catalog/types.js';

export type { AreaTemplate, CheckTemplate } from './catalog/types.js';

export const auditCatalog: AreaTemplate[] = [...coreAuditCatalog, ...extendedAuditCatalog];
