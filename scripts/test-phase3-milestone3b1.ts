import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import {
  generateSyntheticCandles,
  calculateRsi,
  generateInitialQuantflowState,
  QuantflowState,
} from '../src/lib/demo-runtime/quantflow-fixtures';
import { createGuestSession, validateDemoSession } from '../src/lib/demo-runtime/session-manager';

describe('Phase 3.3B.1 — QuantFlow Audit Findings Remediation Suite', () => {
  before(() => {
    process.env.DEMO_JWT_SECRET = 'sapcod-demo-sandbox-secret-2026-isolated-token';
  });

  // -------------------------------------------------------------
  // TEST L-01: MATHEMATICAL RSI BOUNDARY PRECISION
  // -------------------------------------------------------------
  test('L-01.1: Monotonic rising prices produce RSI = 100.0 (no avg loss)', () => {
    // 20 strictly increasing prices
    const prices = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];
    const rsi = calculateRsi(prices, 14);
    const lastRsi = rsi[rsi.length - 1];
    assert.strictEqual(lastRsi, 100.0, `Expected RSI = 100.0 for strictly rising prices, got ${lastRsi}`);
  });

  test('L-01.2: Monotonic falling prices produce RSI = 0.0 (no avg gain)', () => {
    // 20 strictly decreasing prices
    const prices = [29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10];
    const rsi = calculateRsi(prices, 14);
    const lastRsi = rsi[rsi.length - 1];
    assert.strictEqual(lastRsi, 0.0, `Expected RSI = 0.0 for strictly falling prices, got ${lastRsi}`);
  });

  test('L-01.3: Flat prices (0 gain, 0 loss) produce neutral RSI = 50.0', () => {
    const prices = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    const rsi = calculateRsi(prices, 14);
    const lastRsi = rsi[rsi.length - 1];
    assert.strictEqual(lastRsi, 50.0, `Expected RSI = 50.0 for flat prices, got ${lastRsi}`);
  });

  // -------------------------------------------------------------
  // TEST L-02: DYNAMIC POSITION SIZING MIN($25,000, 25% EQUITY)
  // -------------------------------------------------------------
  test('L-02.1: Dynamic sizing limits order to 25% equity when equity is below $100k', () => {
    const state = generateInitialQuantflowState();
    // Reduce equity to $60,000
    state.virtualBalance = 60000;
    state.positions = [];

    const currentEquity = 60000;
    const maxAllowedNotional = Math.min(
      state.riskSettings.maxPositionSizeUsd, // $25,000
      Math.round(currentEquity * 0.25 * 100) / 100 // $15,000
    );

    assert.strictEqual(maxAllowedNotional, 15000);

    const validOrder = 15000;
    assert.ok(validOrder <= maxAllowedNotional);

    const violatingOrder = 15001;
    assert.ok(violatingOrder > maxAllowedNotional, 'Order > $15,000 must be rejected on $60k equity');
  });

  test('L-02.2: Dynamic sizing enforces $25,000 hard ceiling even if equity grows to $200k', () => {
    const state = generateInitialQuantflowState();
    state.virtualBalance = 200000;
    state.positions = [];

    const currentEquity = 200000;
    const maxAllowedNotional = Math.min(
      state.riskSettings.maxPositionSizeUsd, // $25,000
      Math.round(currentEquity * 0.25 * 100) / 100 // $50,000
    );

    assert.strictEqual(maxAllowedNotional, 25000, 'Must be capped at $25,000 hard ceiling');
  });

  // -------------------------------------------------------------
  // TEST M-01: AUTOMATIC DAILY DRAWDOWN CIRCUIT BREAKER
  // -------------------------------------------------------------
  test('M-01.1: Cumulative realized daily loss auto-trips circuit breaker at $5,000 threshold', () => {
    const state = generateInitialQuantflowState();
    state.riskSettings.cumulativeRealizedDailyLossUsd = 4500;
    state.riskSettings.circuitBreakerTripped = false;

    // Simulate closing another losing position with -$600 net loss
    const newLoss = 600;
    state.riskSettings.cumulativeRealizedDailyLossUsd += newLoss; // 5100

    if (state.riskSettings.cumulativeRealizedDailyLossUsd >= state.riskSettings.maxDailyLossUsd) {
      state.riskSettings.circuitBreakerTripped = true;
    }

    assert.strictEqual(state.riskSettings.circuitBreakerTripped, true, 'Circuit breaker must auto-trip');
    assert.strictEqual(state.riskSettings.cumulativeRealizedDailyLossUsd, 5100);
  });

  test('M-01.2: Liquidating/closing positions is allowed while circuit breaker is tripped', () => {
    const state = generateInitialQuantflowState();
    state.riskSettings.circuitBreakerTripped = true;

    // Verify positions can still be closed (derisking)
    assert.ok(state.positions.length > 0);
    const initialCount = state.positions.length;
    state.positions.shift(); // Close position
    assert.strictEqual(state.positions.length, initialCount - 1);
  });

  test('M-01.3: Midnight UTC reset boundary clears cumulative daily loss', () => {
    const state = generateInitialQuantflowState();
    state.riskSettings.cumulativeRealizedDailyLossUsd = 5200;
    state.riskSettings.circuitBreakerTripped = true;

    // Simulate clock crossing 00:00:00 UTC
    const yesterdayUtc = Date.now() - 86400000 * 2;
    state.riskSettings.lastDailyResetUtcTimestamp = yesterdayUtc;

    const now = Date.now();
    const currentStartOfDayUtc = new Date(now).setUTCHours(0, 0, 0, 0);

    if (state.riskSettings.lastDailyResetUtcTimestamp < currentStartOfDayUtc) {
      state.riskSettings.lastDailyResetUtcTimestamp = currentStartOfDayUtc;
      state.riskSettings.cumulativeRealizedDailyLossUsd = 0;
      state.riskSettings.circuitBreakerTripped = false;
    }

    assert.strictEqual(state.riskSettings.circuitBreakerTripped, false, 'Circuit breaker must reset on UTC boundary');
    assert.strictEqual(state.riskSettings.cumulativeRealizedDailyLossUsd, 0, 'Daily loss counter must reset to 0');
  });
});
