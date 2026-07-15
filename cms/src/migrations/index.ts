import * as migration_20260715_191132_initial from './20260715_191132_initial';

export const migrations = [
  {
    up: migration_20260715_191132_initial.up,
    down: migration_20260715_191132_initial.down,
    name: '20260715_191132_initial'
  },
];
