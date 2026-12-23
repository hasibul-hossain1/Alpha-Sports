#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2836ac517ee0544849da12a69a28b79c4fbfd35a09c98611ed826a9b9eaa1ff9/contract';
import startContract from '../../snapshots/2836ac517ee0544849da12a69a28b79c4fbfd35a09c98611ed826a9b9eaa1ff9/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bca561ea9c8ebd477fc407560427d4d2bde990d9880a9555d3f9a990bda28d96/contract';
import endContract from '../../snapshots/bca561ea9c8ebd477fc407560427d4d2bde990d9880a9555d3f9a990bda28d96/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'Booking',
        constraint: 'Booking_sportId_fkey',
        kind: 'foreignKey',
      }),
      this.addColumn({
        schema: 'public',
        table: 'Sport',
        column: col('deletedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.setNotNull({ schema: 'public', table: 'Booking', column: 'sportId' }),
      this.addForeignKey({
        schema: 'public',
        table: 'Booking',
        foreignKey: {
          name: 'Booking_sportId_fkey',
          columns: ['sportId'],
          references: { schema: 'public', table: 'Sport', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
