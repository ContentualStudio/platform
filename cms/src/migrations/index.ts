import * as migration_20260715_191132_initial from './20260715_191132_initial';
import * as migration_20260720_094611_content_mirror_jobs from './20260720_094611_content_mirror_jobs';
import * as migration_20260721_205539_engine_rule_authoring from './20260721_205539_engine_rule_authoring';

export const migrations = [
  {
    up: migration_20260715_191132_initial.up,
    down: migration_20260715_191132_initial.down,
    name: '20260715_191132_initial',
  },
  {
    up: migration_20260720_094611_content_mirror_jobs.up,
    down: migration_20260720_094611_content_mirror_jobs.down,
    name: '20260720_094611_content_mirror_jobs',
  },
  {
    up: migration_20260721_205539_engine_rule_authoring.up,
    down: migration_20260721_205539_engine_rule_authoring.down,
    name: '20260721_205539_engine_rule_authoring',
  },
];
