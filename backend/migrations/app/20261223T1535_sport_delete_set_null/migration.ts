#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2836ac517ee0544849da12a69a28b79c4fbfd35a09c98611ed826a9b9eaa1ff9/contract';
import endContract from '../../snapshots/2836ac517ee0544849da12a69a28b79c4fbfd35a09c98611ed826a9b9eaa1ff9/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e509c798cba8cedb7c89dcb8610afb73dab5f35a8c6996792c44a9294ff24485/contract';
import startContract from '../../snapshots/e509c798cba8cedb7c89dcb8610afb73dab5f35a8c6996792c44a9294ff24485/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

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
      this.dropNotNull({ schema: 'public', table: 'Booking', column: 'sportId' }),
      this.addForeignKey({
        schema: 'public',
        table: 'Booking',
        foreignKey: {
          name: 'Booking_sportId_fkey',
          columns: ['sportId'],
          references: { schema: 'public', table: 'Sport', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
