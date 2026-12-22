import { describe, expect, it } from 'vitest';
import { salesRowsToCsv, type SalesRow } from '@/lib/sales-report';

const row = (over: Partial<SalesRow> = {}): SalesRow => ({
  id: 'RYFT-1', createdAt: '2026-12-22T10:00:00Z', customer: 'Asha K', phone: '9876543210', itemCount: 2,
  payment: 'cod', paymentState: 'cod_to_collect', status: 'Placed', delivery: 'standard',
  subtotal: 1000, discount: 100, shipping: 0, total: 900, coupon: '', refunded: 0, returnState: 'none', test: false, ...over,
});

describe('sales report CSV', () => {
  it('writes a header and one line per order with net after refunds', () => {
    const csv = salesRowsToCsv([row({ refunded: 300, returnState: 'received' })]).split('\r\n');
    expect(csv).toHaveLength(2);
    expect(csv[0]).toContain('Payment type');
    expect(csv[1]).toContain('Cash on delivery');
    expect(csv[1]).toContain(',900,300,600,');
    expect(csv[1]).toContain('received');
  });
  it('quotes commas and quotes, and defuses spreadsheet formulas', () => {
    const csv = salesRowsToCsv([row({ customer: 'Doe, "Jo"', phone: '+919876543210' }), row({ customer: '=HYPERLINK("x")' })]);
    expect(csv).toContain('"Doe, ""Jo"""');
    expect(csv).toContain("'+919876543210");
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
