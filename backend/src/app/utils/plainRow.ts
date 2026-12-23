type ColumnBrand = { readonly __varcharLength: number } | { readonly __timeStringPrecision: number };

// Prisma marks varchar and time values with their column's size. Application code uses plain strings.
export type PlainRow<Row> = {
  [Key in keyof Row]: Row[Key] extends infer Value ? (Value extends ColumnBrand ? string : Value) : never;
};
