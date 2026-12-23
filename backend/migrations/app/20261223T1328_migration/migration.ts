#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/20f81b5c32441a1964f9d5f662d014f0dc4287e8e075232bda78f76838f89509/contract';
import startContract from '../../snapshots/20f81b5c32441a1964f9d5f662d014f0dc4287e8e075232bda78f76838f89509/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/50af7078afcb0f062b0e08017025761e1afb1fcdd931007429f87a293c7507bd/contract';
import endContract from '../../snapshots/50af7078afcb0f062b0e08017025761e1afb1fcdd931007429f87a293c7507bd/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  rawSql,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      // The starter table has no phone numbers or password hashes to backfill.
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'User',
        column: 'mobileNumber',
        type: 'character varying(255)',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'User',
        column: 'passwordHash',
        type: 'character varying(255)',
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'BookingStatus',
        members: ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Expired'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PaymentMethod',
        members: ['Online Payment', 'Cash'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PaymentStatus',
        members: ['Pending', 'Paid', 'Failed'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PaymentType',
        members: ['Advance', 'Due', 'Refund'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'UserRole',
        members: ['Player', 'Staff', 'Admin'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'UserStatus',
        members: ['Active', 'Suspended'],
      }),
      this.dropDefault({ schema: 'public', table: 'User', column: 'id' }),
      this.createTable({
        schema: 'public',
        table: 'BlockedSlot',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('fieldId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('startAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('blocked_time_valid_01061a16', sql`"endAt" > "startAt"`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Booking',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerName', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('customerPhone', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('endAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('fieldId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('slotId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sportId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('startAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', '"BookingStatus"', {
            notNull: true,
            default: lit('Pending'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'BookingStatus' } },
          }),
          col('totalAmount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('booking_amount_valid_a0230a06', sql`"totalAmount" >= 0`),
          checkExpression('booking_time_valid_01061a16', sql`"endAt" > "startAt"`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Field',
        columns: [
          col('closeTime', 'time(0)', {
            notNull: true,
            codecRef: { codecId: 'pg/time-string@1', typeParams: { precision: 0 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('openTime', 'time(0)', {
            notNull: true,
            codecRef: { codecId: 'pg/time-string@1', typeParams: { precision: 0 } },
          }),
          col('size', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Payment',
        columns: [
          col('amount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('bookingId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('method', '"PaymentMethod"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PaymentMethod' } },
          }),
          col('paymentProvider', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('receivedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', '"PaymentStatus"', {
            notNull: true,
            default: lit('Pending'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PaymentStatus' } },
          }),
          col('transactionId', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('type', '"PaymentType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PaymentType' } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('payment_amount_valid_2612d8b9', sql`amount > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'PricingRule',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('daysOfWeek', 'int4[]', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/int4@1', many: true },
          }),
          col('endDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('price', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('priority', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('slotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('startDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'PricingRule_daysOfWeek_elem_not_null_2af7e1cc',
            sql`array_position("daysOfWeek", NULL) IS NULL`,
          ),
          checkExpression('rule_date_range_valid_2aa69aa6', sql`"startDate" <= "endDate"`),
          checkExpression('rule_price_valid_faabb23d', sql`price >= 0`),
          checkExpression(
            'rule_weekdays_valid_b4aea8b8',
            sql`"daysOfWeek" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Slot',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('endTime', 'time(0)', {
            notNull: true,
            codecRef: { codecId: 'pg/time-string@1', typeParams: { precision: 0 } },
          }),
          col('fieldId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('price', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('startTime', 'time(0)', {
            notNull: true,
            codecRef: { codecId: 'pg/time-string@1', typeParams: { precision: 0 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('slot_price_valid_faabb23d', sql`price >= 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Sport',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('iconUrl', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('sortOrder', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('avatarUrl', 'character varying(255)', {
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('createdAt', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('deletedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('emailVerifiedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('role', '"UserRole"', {
          notNull: true,
          default: lit('Player'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'UserRole' } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('status', '"UserStatus"', {
          notNull: true,
          default: lit('Active'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'UserStatus' } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('updatedAt', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'User',
        column: 'id',
        type: 'uuid',
        using: 'gen_random_uuid()',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'User',
        column: 'name',
        type: 'character varying(255)',
        using: '"name"::varchar(255)',
      }),
      this.setNotNull({ schema: 'public', table: 'User', column: 'name' }),
      this.alterColumnType({
        schema: 'public',
        table: 'User',
        column: 'email',
        type: 'character varying(255)',
      }),
      this.addUnique({
        schema: 'public',
        table: 'Payment',
        constraint: 'Payment_transactionId_key',
        columns: ['transactionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Sport',
        constraint: 'Sport_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_mobileNumber_key',
        columns: ['mobileNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BlockedSlot',
        index: 'BlockedSlot_fieldId_idx_44d815d7',
        columns: ['fieldId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BlockedSlot',
        index: 'BlockedSlot_fieldId_startAt_idx_5c0a4a87',
        columns: ['fieldId', 'startAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_fieldId_idx_44d815d7',
        columns: ['fieldId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_fieldId_startAt_idx_5c0a4a87',
        columns: ['fieldId', 'startAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_slotId_idx_4d7c6bc9',
        columns: ['slotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_sportId_idx_2a876157',
        columns: ['sportId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_status_expiresAt_idx_c206f415',
        columns: ['status', 'expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Booking',
        index: 'Booking_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Payment',
        index: 'Payment_bookingId_idx_17848f4a',
        columns: ['bookingId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Payment',
        index: 'Payment_receivedById_idx_78db0ce0',
        columns: ['receivedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PricingRule',
        index: 'PricingRule_slotId_idx_4d7c6bc9',
        columns: ['slotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Slot',
        index: 'Slot_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Slot',
        index: 'Slot_fieldId_idx_44d815d7',
        columns: ['fieldId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Slot',
        index: 'Slot_fieldId_isActive_idx_3b34cd50',
        columns: ['fieldId', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sport',
        index: 'Sport_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BlockedSlot',
        foreignKey: {
          name: 'BlockedSlot_fieldId_fkey',
          columns: ['fieldId'],
          references: { schema: 'public', table: 'Field', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Booking',
        foreignKey: {
          name: 'Booking_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Booking',
        foreignKey: {
          name: 'Booking_fieldId_fkey',
          columns: ['fieldId'],
          references: { schema: 'public', table: 'Field', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Booking',
        foreignKey: {
          name: 'Booking_slotId_fkey',
          columns: ['slotId'],
          references: { schema: 'public', table: 'Slot', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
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
      this.addForeignKey({
        schema: 'public',
        table: 'Booking',
        foreignKey: {
          name: 'Booking_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Payment',
        foreignKey: {
          name: 'Payment_bookingId_fkey',
          columns: ['bookingId'],
          references: { schema: 'public', table: 'Booking', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Payment',
        foreignKey: {
          name: 'Payment_receivedById_fkey',
          columns: ['receivedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PricingRule',
        foreignKey: {
          name: 'PricingRule_slotId_fkey',
          columns: ['slotId'],
          references: { schema: 'public', table: 'Slot', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Slot',
        foreignKey: {
          name: 'Slot_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Slot',
        foreignKey: {
          name: 'Slot_fieldId_fkey',
          columns: ['fieldId'],
          references: { schema: 'public', table: 'Field', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Sport',
        foreignKey: {
          name: 'Sport_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.createExtension({ extension: 'btree_gist' }),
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
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
