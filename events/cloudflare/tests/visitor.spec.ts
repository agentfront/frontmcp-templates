import { expect, it } from 'vitest';

import { networkOf, visitorOf } from '@/lib/visitor';

const from = (headers: Record<string, string>) => visitorOf(new Request('http://localhost', { headers }));

it('counts a whole IPv6 network as one visitor', () => {
  expect(networkOf('2001:db8:1:2:aaaa::1')).toBe(networkOf('2001:db8:1:2:bbbb:1:2:3'));
  expect(networkOf('2001:db8::1')).toBe('2001:db8:0:0');
  expect(networkOf('2001:db8:1:3::1')).not.toBe(networkOf('2001:db8:1:2::1'));
  expect(networkOf('203.0.113.7')).toBe('203.0.113.7');
});

it('keeps no readable address, and believes only the header of Cloudflare', () => {
  expect(from({ 'cf-connecting-ip': '203.0.113.7' })).toMatch(/^[0-9a-f]{32}$/);
  expect(from({ 'cf-connecting-ip': '203.0.113.7' })).not.toBe(from({ 'cf-connecting-ip': '203.0.113.8' }));
  expect(from({ 'cf-connecting-ip': '203.0.113.7', 'x-real-ip': '1.1.1.1', 'x-forwarded-for': '1.1.1.1' })).toBe(from({ 'cf-connecting-ip': '203.0.113.7' }));
});
