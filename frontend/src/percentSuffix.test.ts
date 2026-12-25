import { expect, it } from 'vitest';
import { percentSuffix } from './percentSuffix';

it('yüzdenin okunuşuna göre ek seçer', () => {
  const read = (n: number) => `%${n}${percentSuffix(n)}`;
  expect([5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(read)).toEqual([
    '%5’i', '%10’u', '%15’i', '%20’si', '%30’u', '%40’ı', '%50’si', '%60’ı', '%70’i', '%80’i', '%90’ı', '%100’ü',
  ]);
  expect([0, 3, 6, 12.5, 33.33, 2.05].map(read)).toEqual(['%0’ı', '%3’ü', '%6’sı', '%12.5’i', '%33.33’ü', '%2.05’i']);
});
