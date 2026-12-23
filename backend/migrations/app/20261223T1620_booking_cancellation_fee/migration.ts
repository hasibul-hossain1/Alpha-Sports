#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/bca561ea9c8ebd477fc407560427d4d2bde990d9880a9555d3f9a990bda28d96/contract';
import startContract from '../../snapshots/bca561ea9c8ebd477fc407560427d4d2bde990d9880a9555d3f9a990bda28d96/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/de28566fb44c4be5182419d274813f2b5f93345d04614b3b393c9f1871c42b86/contract';
import endContract from '../../snapshots/de28566fb44c4be5182419d274813f2b5f93345d04614b3b393c9f1871c42b86/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Booking',
        column: col('cancellationFee', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Booking',
        constraint: 'booking_cancellation_fee_valid_770aa9bd',
        expression: sql`"cancellationFee" >= 0`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
