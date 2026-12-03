#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2334db51d48f27dc68d790415ba74937bd75b9fdefdc34d86063ba63374d4515/contract';
import startContract from '../../snapshots/2334db51d48f27dc68d790415ba74937bd75b9fdefdc34d86063ba63374d4515/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/2a519441f5377190bd1266efe53af61e21ea1483aab3cd2a3f42768d0171b57e/contract';
import endContract from '../../snapshots/2a519441f5377190bd1266efe53af61e21ea1483aab3cd2a3f42768d0171b57e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'PostReaction',
        columns: [
          col('browserId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('postId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('reaction', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PostReaction',
        constraint: 'PostReaction_postId_browserId_key',
        columns: ['postId', 'browserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PostReaction',
        index: 'PostReaction_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PostReaction',
        index: 'PostReaction_postId_idx_a7a72715',
        columns: ['postId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PostReaction',
        index: 'PostReaction_postId_reaction_idx_664a9d51',
        columns: ['postId', 'reaction'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PostReaction',
        foreignKey: {
          name: 'PostReaction_postId_fkey',
          columns: ['postId'],
          references: { schema: 'public', table: 'Post', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
