#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0940814b015af194f9fb2a9a7eafd05e1c9a5733579a8f9e059e91155ea6fa9c/contract';
import endContract from '../../snapshots/0940814b015af194f9fb2a9a7eafd05e1c9a5733579a8f9e059e91155ea6fa9c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/2a519441f5377190bd1266efe53af61e21ea1483aab3cd2a3f42768d0171b57e/contract';
import startContract from '../../snapshots/2a519441f5377190bd1266efe53af61e21ea1483aab3cd2a3f42768d0171b57e/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db, contract } = postgres({ contract: contractFromJson<End>(endContract) });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'PostReaction',
        constraint: 'PostReaction_postId_browserId_key',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'PostReaction',
        index: 'PostReaction_createdAt_idx_9575dbd7',
      }),
      this.dropColumn({ schema: 'public', table: 'PostReaction', column: 'browserId' }),
      this.createTable({
        schema: 'public',
        table: 'Comment',
        columns: [
          col('body', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deletedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('parentId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('postId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('spamReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('spamScore', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('approved'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('isBanned', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('spamStrikes', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      // Reaksi anonim lama tidak bisa dipetakan ke akun; hitungan di-reset ke nol (keputusan produk).
      this.dataTransform(contract, 'reset-anonymous-reactions', {
        check: () => db.public.PostReaction.select('id').limit(1),
        run: () => db.public.PostReaction.delete(),
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'PostReaction',
        column: 'userId',
        type: 'int4',
      }),
      this.addUnique({
        schema: 'public',
        table: 'PostReaction',
        constraint: 'PostReaction_postId_userId_key',
        columns: ['postId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_parentId_idx_6a68f597',
        columns: ['parentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_postId_idx_a7a72715',
        columns: ['postId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_postId_status_createdAt_idx_b02c924f',
        columns: ['postId', 'status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_status_createdAt_idx_58610442',
        columns: ['status', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PostReaction',
        index: 'PostReaction_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Comment',
        foreignKey: {
          name: 'Comment_postId_fkey',
          columns: ['postId'],
          references: { schema: 'public', table: 'Post', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Comment',
        foreignKey: {
          name: 'Comment_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Comment',
        foreignKey: {
          name: 'Comment_parentId_fkey',
          columns: ['parentId'],
          references: { schema: 'public', table: 'Comment', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PostReaction',
        foreignKey: {
          name: 'PostReaction_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
