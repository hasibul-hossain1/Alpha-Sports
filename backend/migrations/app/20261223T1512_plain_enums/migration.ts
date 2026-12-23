#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/a8653d32979bcac9888c66eb23c3bd6e9e3f528f205857da20e43f8cafaa2952/contract';
import startContract from '../../snapshots/a8653d32979bcac9888c66eb23c3bd6e9e3f528f205857da20e43f8cafaa2952/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e509c798cba8cedb7c89dcb8610afb73dab5f35a8c6996792c44a9294ff24485/contract';
import endContract from '../../snapshots/e509c798cba8cedb7c89dcb8610afb73dab5f35a8c6996792c44a9294ff24485/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  lit,
  rawSql,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      // booking_no_overlap filters on the native BookingStatus type, so it is rebuilt around the change.
      rawSql({
        id: 'booking.dropNoOverlap',
        label: 'Drop the overlap constraint while Booking.status changes type',
        operationClass: 'destructive',
        target: { id: 'postgres' },
        precheck: [
          {
            description: 'ensure the booking exclusion constraint exists',
            sql: `
              SELECT EXISTS (
                SELECT 1
                FROM pg_catalog.pg_constraint
                WHERE conrelid = 'public."Booking"'::regclass
                  AND conname = 'booking_no_overlap'
              )
            `,
          },
        ],
        execute: [
          {
            description: 'drop the booking exclusion constraint',
            sql: 'ALTER TABLE public."Booking" DROP CONSTRAINT booking_no_overlap',
          },
        ],
        postcheck: [
          {
            description: 'verify that the booking exclusion constraint is gone',
            sql: `
              SELECT NOT EXISTS (
                SELECT 1
                FROM pg_catalog.pg_constraint
                WHERE conrelid = 'public."Booking"'::regclass
                  AND conname = 'booking_no_overlap'
              )
            `,
          },
        ],
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'Payment',
        column: 'method',
        type: 'text',
        using: `CASE "method"::text WHEN 'Online Payment' THEN 'OnlinePayment' ELSE "method"::text END`,
      }),
      this.alterColumnType({ schema: 'public', table: 'Booking', column: 'status', type: 'text' }),
      this.setDefault({
        schema: 'public',
        table: 'Booking',
        column: col('status', 'text', {
          default: lit('Pending'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.alterColumnType({ schema: 'public', table: 'Payment', column: 'status', type: 'text' }),
      this.setDefault({
        schema: 'public',
        table: 'Payment',
        column: col('status', 'text', {
          default: lit('Pending'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.alterColumnType({ schema: 'public', table: 'Payment', column: 'type', type: 'text' }),
      this.alterColumnType({ schema: 'public', table: 'User', column: 'role', type: 'text' }),
      this.setDefault({
        schema: 'public',
        table: 'User',
        column: col('role', 'text', { default: lit('Player'), codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.alterColumnType({ schema: 'public', table: 'User', column: 'status', type: 'text' }),
      this.setDefault({
        schema: 'public',
        table: 'User',
        column: col('status', 'text', {
          default: lit('Active'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Booking',
        constraint: 'Booking_status_check_7f3f3ebd',
        expression: sql`"status" IN ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Expired')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Payment',
        constraint: 'Payment_method_check_7114bb2c',
        expression: sql`"method" IN ('OnlinePayment', 'Cash')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Payment',
        constraint: 'Payment_status_check_d6cc8c07',
        expression: sql`"status" IN ('Pending', 'Paid', 'Failed')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Payment',
        constraint: 'Payment_type_check_dab4d555',
        expression: sql`"type" IN ('Advance', 'Due', 'Refund')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'User',
        constraint: 'User_role_check_7cabe6ca',
        expression: sql`"role" IN ('Player', 'Staff', 'Admin')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'User',
        constraint: 'User_status_check_ba4e772b',
        expression: sql`"status" IN ('Active', 'Suspended')`,
      }),
      rawSql({
        id: 'booking.noOverlap',
        label: 'Prevent overlapping active bookings for a field',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [
          {
            description: 'ensure the booking exclusion constraint name is available',
            sql: `
              SELECT NOT EXISTS (
                SELECT 1
                FROM pg_catalog.pg_constraint
                WHERE conrelid = 'public."Booking"'::regclass
                  AND conname = 'booking_no_overlap'
              )
            `,
          },
        ],
        execute: [
          {
            description: 'add the booking exclusion constraint',
            sql: `
              ALTER TABLE public."Booking"
              ADD CONSTRAINT booking_no_overlap
              EXCLUDE USING gist (
                "fieldId" WITH =,
                tstzrange("startAt", "endAt", '[)') WITH &&
              )
              WHERE (status IN ('Pending', 'Confirmed'))
            `,
          },
        ],
        postcheck: [
          {
            description: 'verify that the booking exclusion constraint exists',
            sql: `
              SELECT EXISTS (
                SELECT 1
                FROM pg_catalog.pg_constraint
                WHERE conrelid = 'public."Booking"'::regclass
                  AND conname = 'booking_no_overlap'
                  AND contype = 'x'
                  AND convalidated
              )
            `,
          },
        ],
      }),
      // Columns must stop using the native types before the types are dropped.
      this.dropNativeEnumType({ schema: 'public', typeName: 'BookingStatus' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'PaymentMethod' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'PaymentStatus' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'PaymentType' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'UserRole' }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'UserStatus' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
