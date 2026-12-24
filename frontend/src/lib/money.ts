// Amounts are whole taka. This gives 1,00,000 for one lakh, as people write it in Bangladesh.
const numbers = new Intl.NumberFormat("en-IN");

export function formatMoney(taka: number): string {
  return `৳${numbers.format(taka)}`;
}
