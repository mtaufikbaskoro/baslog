#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/99f04fd71dad2981865fda6f67930966d652e051212869756c40c8bd59bc5eba/contract';
import endContract from '../../snapshots/99f04fd71dad2981865fda6f67930966d652e051212869756c40c8bd59bc5eba/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c58390d0df1f92c02ec01234af54684da9e9f6a46a4566fd105de4781608fc3f/contract';
import startContract from '../../snapshots/c58390d0df1f92c02ec01234af54684da9e9f6a46a4566fd105de4781608fc3f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('role', 'text', {
          notNull: true,
          default: lit('user'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
