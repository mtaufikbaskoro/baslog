#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/99f04fd71dad2981865fda6f67930966d652e051212869756c40c8bd59bc5eba/contract';
import startContract from '../../snapshots/99f04fd71dad2981865fda6f67930966d652e051212869756c40c8bd59bc5eba/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bbcaf13dd2a80635d1593963702ef6c4918b7df5aeb2dadd1128e973a1facaa6/contract';
import endContract from '../../snapshots/bbcaf13dd2a80635d1593963702ef6c4918b7df5aeb2dadd1128e973a1facaa6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'SiteSetting',
        columns: [
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('value', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['key'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
