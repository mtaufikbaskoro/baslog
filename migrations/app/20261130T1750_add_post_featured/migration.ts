#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/6628e6ba7301bfd6e5561691d7160af991b5c9041035ed3803df8d5109c1350a/contract';
import startContract from '../../snapshots/6628e6ba7301bfd6e5561691d7160af991b5c9041035ed3803df8d5109c1350a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/dc29245591afcf6e65327746987c5d682358bbcfedeb77db17e869473af63a79/contract';
import endContract from '../../snapshots/dc29245591afcf6e65327746987c5d682358bbcfedeb77db17e869473af63a79/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('isFeatured', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'Post',
        index: 'Post_isFeatured_publishedAt_idx_93dc1884',
        columns: ['isFeatured', 'publishedAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
