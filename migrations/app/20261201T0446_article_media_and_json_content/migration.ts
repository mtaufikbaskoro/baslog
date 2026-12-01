#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2334db51d48f27dc68d790415ba74937bd75b9fdefdc34d86063ba63374d4515/contract';
import endContract from '../../snapshots/2334db51d48f27dc68d790415ba74937bd75b9fdefdc34d86063ba63374d4515/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/bbcaf13dd2a80635d1593963702ef6c4918b7df5aeb2dadd1128e973a1facaa6/contract';
import startContract from '../../snapshots/bbcaf13dd2a80635d1593963702ef6c4918b7df5aeb2dadd1128e973a1facaa6/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  placeholder,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'MediaAsset',
        columns: [
          col('altText', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('height', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mimeType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('objectKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('originalName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('postId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sizeBytes', 'int8', { notNull: true, codecRef: { codecId: 'pg/int8@1' } }),
          col('width', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('coverAssetId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'Post',
        column: 'content',
        type: 'jsonb',
        using: sql`CASE
          WHEN "content" IS NULL THEN NULL
          ELSE jsonb_build_object(
            'type', 'doc',
            'content', jsonb_build_array(jsonb_build_object(
              'type', 'paragraph',
              'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', "content"))
            ))
          )
        END`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'MediaAsset',
        constraint: 'MediaAsset_objectKey_key',
        columns: ['objectKey'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MediaAsset',
        index: 'MediaAsset_postId_idx_a7a72715',
        columns: ['postId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Post',
        index: 'Post_coverAssetId_idx_1284f621',
        columns: ['coverAssetId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MediaAsset',
        foreignKey: {
          name: 'MediaAsset_postId_fkey',
          columns: ['postId'],
          references: { schema: 'public', table: 'Post', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Post',
        foreignKey: {
          name: 'Post_coverAssetId_fkey',
          columns: ['coverAssetId'],
          references: { schema: 'public', table: 'MediaAsset', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
