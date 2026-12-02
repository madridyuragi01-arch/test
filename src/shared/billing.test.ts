import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MONTHLY_PRICE_UZS,
  calculateNextSubscriptionEnd,
  calculateSubscriptionAmount,
  computeSubscriptionState,
  detectCardNetwork,
  formatUzs,
  normalizeUzbekPhone,
  validateCardInput,
  validateUzbekPhone,
} from './billing';

test('monthly subscription price is 20,000 UZS', () => {
  assert.equal(MONTHLY_PRICE_UZS, 20000);
  assert.equal(calculateSubscriptionAmount(1), 20000);
  assert.equal(calculateSubscriptionAmount(3), 60000);
  assert.equal(formatUzs(20000), "20 000 so'm");
});

test('pending or rejected centers cannot access workspace', () => {
  const now = Date.parse('2026-12-01T10:00:00.000Z');
  const pendingState = computeSubscriptionState(
    {
      status: 'pending',
      trialEndsAt: '2026-12-10T10:00:00.000Z',
      subscriptionEndsAt: null,
    },
    now,
  );
  assert.equal(pendingState.status, 'unstarted');
  assert.equal(pendingState.isAccessAllowed, false);
});

test('approved center gets 7-day free trial access before expiry', () => {
  const now = Date.parse('2026-12-01T10:00:00.000Z');
  const trialEnds = new Date(now + 5 * 24 * 3600 * 1000 + 4 * 3600 * 1000).toISOString();
  const state = computeSubscriptionState(
    {
      status: 'approved',
      trialEndsAt: trialEnds,
      subscriptionEndsAt: null,
    },
    now,
  );
  assert.equal(state.status, 'trial');
  assert.equal(state.isAccessAllowed, true);
  assert.equal(state.daysRemaining, 5);
  assert.equal(state.hoursRemaining, 4);
});

test('expired trial blocks access until monthly payment is made', () => {
  const now = Date.parse('2026-12-10T10:00:00.000Z');
  const expiredState = computeSubscriptionState(
    {
      status: 'approved',
      trialEndsAt: '2026-12-08T10:00:00.000Z',
      subscriptionEndsAt: null,
    },
    now,
  );
  assert.equal(expiredState.status, 'expired');
  assert.equal(expiredState.isAccessAllowed, false);

  const nextEnd = calculateNextSubscriptionEnd(null, now, 1);
  const activeState = computeSubscriptionState(
    {
      status: 'approved',
      trialEndsAt: '2026-12-08T10:00:00.000Z',
      subscriptionEndsAt: nextEnd,
    },
    now,
  );
  assert.equal(activeState.status, 'active');
  assert.equal(activeState.isAccessAllowed, true);
  assert.equal(activeState.daysRemaining, 30);
});

test('Uzcard, Humo, Visa, and Mastercard detection and validation', () => {
  assert.equal(detectCardNetwork('8600 1234 5678 9012'), 'uzcard');
  assert.equal(detectCardNetwork('9860 1234 5678 9012'), 'humo');
  assert.equal(detectCardNetwork('4242 4242 4242 4242'), 'visa');
  assert.equal(detectCardNetwork('5500 1234 5678 9012'), 'mastercard');

  const okUzcard = validateCardInput({
    cardNumber: '8600 4901 2345 6789',
    expiry: '12/28',
    holderName: 'AZIZBEK KARIMOV',
    nowDate: new Date('2026-12-01T00:00:00Z'),
  });
  assert.equal(okUzcard.valid, true);
  assert.equal(okUzcard.network, 'uzcard');

  const expiredCard = validateCardInput({
    cardNumber: '9860 4901 2345 6789',
    expiry: '10/25',
    holderName: 'AZIZBEK KARIMOV',
    nowDate: new Date('2026-12-01T00:00:00Z'),
  });
  assert.equal(expiredCard.valid, false);
});

test('Uzbekistan phone normalization and validation', () => {
  assert.equal(normalizeUzbekPhone('90 123 45 67'), '+998901234567');
  assert.equal(validateUzbekPhone('+998 90 123 45 67'), true);
  assert.equal(validateUzbekPhone('12345'), false);
});
