import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Decimal } from '@gold/pricing';
import { money, grams, profit, rate, quoteValue, stonePrice, gramPrice } from '../apps/api/src/lib/decimal-fields';

const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE amounts (value TEXT NOT NULL)');
const insert = db.prepare('INSERT INTO amounts VALUES (?)');
for (const [stored, expected] of [
  [money(1.005), '1.01'], [money(1.0049), '1.00'], [profit(5), '5.00'],
  [grams(3.0125), '3.013'], [grams(-0.0005), '-0.001'], [gramPrice(7.12005), '7.1201'],
  [rate(7.1234565), '7.123457'], [quoteValue(2650.5), '2650.500000'], [stonePrice(0), '0.00'],
]) {
  assert.equal(stored, expected);
  const { lastInsertRowid } = insert.run(stored);
  assert.equal(db.prepare('SELECT value FROM amounts WHERE rowid=?').get(lastInsertRowid)?.value, expected);
}
assert.equal(stonePrice(null), null);
assert.equal(gramPrice(null), null);
assert.throws(() => money(1e12));
assert.throws(() => grams(1e7));
assert.throws(() => rate(Infinity));
assert.throws(() => quoteValue(NaN));
assert.equal(new Decimal(money(0.1)).plus(money(0.2)).toFixed(2), '0.30');
db.close();
console.log('PASS: decimal scales, rounding, missing values, bounds and sums');
