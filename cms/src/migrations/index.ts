import * as migration_20260715_191132_initial from './20260715_191132_initial';
import * as migration_20260720_094611_content_mirror_jobs from './20260720_094611_content_mirror_jobs';

export const migrations = [
  {
    up: migration_20260715_191132_initial.up,
    down: migration_20260715_191132_initial.down,
    name: '20260715_191132_initial',
  },
  {
    up: migration_20260720_094611_content_mirror_jobs.up,
    down: migration_20260720_094611_content_mirror_jobs.down,
    name: '20260720_094611_content_mirror_jobs'
  },
];
