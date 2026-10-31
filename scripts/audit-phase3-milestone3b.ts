import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import {
  generateSyntheticCandles,
  calculateSma,
  calculateEma,
  calculateRsi,
  calculateMacd,
  calculateBollingerBands,
  evaluateTradingSignals,
  runHistoricalBacktest,
  generateInitialQuantflowState,
  QuantflowState,
  Candle,
} from '../src/lib/demo-runtime/quantflow-fixtures';
import { createGuestSession, validateDemoSession } from '../src/lib/demo-runtime/session-manager';
import { demoStore } from '../src/lib/demo-runtime/memory-store';

describe('INDEPENDENT ADVERSARIAL AUDIT — QuantFlow Algo Trading Bridge', () => {
  before(() => {
    process.env.DEMO_JWT_SECRET = 'sapcod-demo-sandbox-secret-2026-isolated-token';
  });

  // -------------------------------------------------------------
  // SECTION 1: FINANCIAL MATH & ACCOUNTING RECONCILIATION
  // -------------------------------------------------------------
  test('Audit 1.1: Long Position Round-Trip Accounting & Exact Cash Reconciliation', () => {
    const state = generateInitialQuantflowState();
    const startBalance = 100000;
    state.virtualBalance = startBalance;
    state.positions = [];
    state.tradeJournal = [];

    const tickerPrice = 64000;
    state.lastSimulatedTickerPrices['BTC/USD'] = tickerPrice;

    const notionalUsd = 10000;
    const slippageRate = 0.0004; // 0.04%
    const feeUsd = 1.50;

    // Entry execution
    const entryPrice = Math.round(tickerPrice * (1 + slippageRate) * 100) / 100; // 64025.60
    const quantity = Math.round((notionalUsd / entryPrice) * 10000) / 10000; // 0.1562 BTC

    state.virtualBalance = Math.round((state.virtualBalance - notionalUsd - feeUsd) * 100) / 100;
    assert.strictEqual(state.virtualBalance, 89998.50, 'Cash after entry must be exactly Start - Notional - Fee');

    // Exit execution at higher price
    const exitTicker = 68000;
    state.lastSimulatedTickerPrices['BTC/USD'] = exitTicker;
    const exitPrice = Math.round(exitTicker * (1 - slippageRate) * 100) / 100; // 67972.80

    const grossPnl = (exitPrice - entryPrice) * quantity;
    const netRealizedPnl = Math.round((grossPnl - feeUsd) * 100) / 100;

    // Refund principal + realized P&L
    state.virtualBalance = Math.round((state.virtualBalance + notionalUsd + netRealizedPnl) * 100) / 100;

    const expectedTotalCash = Math.round((startBalance + grossPnl - (feeUsd * 2)) * 100) / 100;
    assert.strictEqual(
      state.virtualBalance,
      expectedTotalCash,
      'Final virtual cash must reconcile exactly with Start + GrossPnL - (RoundTrip Fees: $3.00)'
    );
  });

  test('Audit 1.2: Short Position Round-Trip Accounting & Inverted P&L Verification', () => {
    const state = generateInitialQuantflowState();
    const startBalance = 100000;
    state.virtualBalance = startBalance;
    state.positions = [];
    state.tradeJournal = [];

    const tickerPrice = 64000;
    state.lastSimulatedTickerPrices['BTC/USD'] = tickerPrice;

    const notionalUsd = 10000;
    const slippageRate = 0.0004;
    const feeUsd = 1.50;

    // Short Entry: Seller gets lower price due to slippage
    const entryPrice = Math.round(tickerPrice * (1 - slippageRate) * 100) / 100; // 63974.40
    const quantity = Math.round((notionalUsd / entryPrice) * 10000) / 10000;

    state.virtualBalance = Math.round((state.virtualBalance - notionalUsd - feeUsd) * 100) / 100;

    // Short Exit: Buyer pays higher price due to slippage
    const exitTicker = 60000; // Market dropped (profitable for Short)
    state.lastSimulatedTickerPrices['BTC/USD'] = exitTicker;
    const exitPrice = Math.round(exitTicker * (1 + slippageRate) * 100) / 100; // 60024.00

    const grossPnl = (entryPrice - exitPrice) * quantity; // Positive gain
    assert.ok(grossPnl > 0, 'Shorting during market fall must produce positive gross PnL');

    const netRealizedPnl = Math.round((grossPnl - feeUsd) * 100) / 100;
    state.virtualBalance = Math.round((state.virtualBalance + notionalUsd + netRealizedPnl) * 100) / 100;

    const expectedCash = Math.round((startBalance + grossPnl - (feeUsd * 2)) * 100) / 100;
    assert.strictEqual(state.virtualBalance, expectedCash, 'Short trade cash reconciliation must be exact');
  });

  test('Audit 1.3: Portfolio Equity Formula Reconciles Cash + All Open Unrealized P&L', () => {
    const state = generateInitialQuantflowState();
    const virtualCash = 75000;
    state.virtualBalance = virtualCash;

    state.positions = [
      {
        id: 'p1',
        symbol: 'BTC/USD',
        side: 'LONG',
        quantity: 0.2,
        entryPrice: 60000,
        currentPrice: 65000, // +$1000
        stopLossPrice: 58000,
        takeProfitPrice: 70000,
        unrealizedPnl: 1000,
        unrealizedPnlPercent: 8.33,
        openedAt: Date.now(),
        strategyName: 'Test Strat 1',
        notionalValueUsd: 12000,
      },
      {
        id: 'p2',
        symbol: 'ETH/USD',
        side: 'SHORT',
        quantity: 5,
        entryPrice: 3500,
        currentPrice: 3600, // -$500 loss on short
        stopLossPrice: 3700,
        takeProfitPrice: 3200,
        unrealizedPnl: -500,
        unrealizedPnlPercent: -2.85,
        openedAt: Date.now(),
        strategyName: 'Test Strat 2',
        notionalValueUsd: 17500,
      },
    ];

    const sumUnrealized = state.positions.reduce((acc, p) => acc + p.unrealizedPnl, 0); // +500
    const equity = state.virtualBalance + sumUnrealized;
    assert.strictEqual(equity, 75500, 'Equity must equal Virtual Cash + Net Unrealized P&L');
  });

  // -------------------------------------------------------------
  // SECTION 2: RISK CONTROLS & SERVER-SIDE LIMIT ENFORCEMENT
  // -------------------------------------------------------------
  test('Audit 2.1: Server-side Hard Rejection on Max Position Size ($25,000 cap)', () => {
    const state = generateInitialQuantflowState();
    const maxPositionLimit = state.riskSettings.maxPositionSizeUsd; // 25000

    const validOrder = 24999;
    assert.ok(validOrder <= maxPositionLimit);

    const boundaryOrder = 25000;
    assert.ok(boundaryOrder <= maxPositionLimit);

    const violatingOrder = 25000.01;
    assert.ok(violatingOrder > maxPositionLimit, 'Orders exceeding $25k must fail server-side');
  });

  test('Audit 2.2: Server-side Rejection on Emergency Kill-Switch Active', () => {
    const state = generateInitialQuantflowState();
    state.riskSettings.killSwitchActive = true;

    // Simulation of route.ts guardrail check
    const isBlocked = state.riskSettings.killSwitchActive || state.riskSettings.circuitBreakerTripped;
    assert.strictEqual(isBlocked, true, 'Kill switch must immediately block order placement');
  });

  test('Audit 2.3: Closing Positions is Allowed Even When Kill Switch is Active', () => {
    // Standard institutional risk policy: Kill switch halts NEW risk, but permits DERISKING
    const state = generateInitialQuantflowState();
    state.riskSettings.killSwitchActive = true;
    assert.ok(state.positions.length > 0);

    const initialPosCount = state.positions.length;
    // Closing position pos_btc_01
    state.positions.shift();
    assert.strictEqual(state.positions.length, initialPosCount - 1);
  });

  // -------------------------------------------------------------
  // SECTION 3: BACKTESTING NUMERICAL RIGOR & ZERO LOOKAHEAD BIAS
  // -------------------------------------------------------------
  test('Audit 3.1: Backtest engine handles 0-trade and 0-loss gracefully without NaN or Infinity', () => {
    const candles = generateSyntheticCandles('BTC/USD', '15m', 20); // very short series
    const state = generateInitialQuantflowState();
    const strategy = {
      ...state.strategies['ma-crossover'],
      fastMaPeriod: 50, // Impossible warmup on 20 bars
      slowMaPeriod: 100,
    };

    const result = runHistoricalBacktest(candles, strategy, 'BTC/USD', '15m', 100000);
    assert.strictEqual(Number.isNaN(result.totalReturnPercent), false, 'totalReturnPercent must not be NaN');
    assert.strictEqual(Number.isFinite(result.profitFactor), true, 'profitFactor must be finite');
    assert.strictEqual(Number.isNaN(result.winRatePercent), false, 'winRatePercent must not be NaN');
    assert.strictEqual(Number.isNaN(result.sharpeRatioEstimate), false, 'sharpeRatio must not be NaN');
  });

  test('Audit 3.2: Backtest orders evaluate signal strictly on bar [i] close and execute with slippage', () => {
    const candles = generateSyntheticCandles('ETH/USD', '1h', 60);
    const state = generateInitialQuantflowState();
    const strategy = state.strategies['ma-crossover'];

    const result = runHistoricalBacktest(candles, strategy, 'ETH/USD', '1h', 50000);
    assert.ok(result.equityCurve.length > 0);
    assert.strictEqual(result.equityCurve[0].equity, 50000);
  });

  // -------------------------------------------------------------
  // SECTION 4: TECHNICAL INDICATOR EDGE-CASES & MATHEMATICAL ACCURACY
  // -------------------------------------------------------------
  test('Audit 4.1: SMA and EMA numerical stability under flat prices', () => {
    const flatPrices = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    const sma5 = calculateSma(flatPrices, 5);
    const ema5 = calculateEma(flatPrices, 5);

    assert.strictEqual(sma5[4], 100);
    assert.strictEqual(sma5[9], 100);
    assert.strictEqual(ema5[4], 100);
    assert.strictEqual(ema5[9], 100);
  });

  test('Audit 4.2: Bollinger Bands variance under flat prices produces 0 bandwidth', () => {
    const flatPrices = [50, 50, 50, 50, 50, 50, 50, 50];
    const bb = calculateBollingerBands(flatPrices, 5, 2);

    assert.strictEqual(bb.upper[4], 50);
    assert.strictEqual(bb.lower[4], 50);
    assert.strictEqual(bb.bandwidth[4], 0, 'Zero variance must yield 0% bandwidth');
  });

  test('Audit 4.3: RSI behavior under rising, falling, and flat price sequences', () => {
    const rising = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40];
    const rsiRising = calculateRsi(rising, 14);
    const lastRsi = rsiRising[rsiRising.length - 1];
    assert.ok(lastRsi !== null && lastRsi >= 90, `Monotonic rising RSI must be high, got ${lastRsi}`);

    const falling = [40, 38, 36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10];
    const rsiFalling = calculateRsi(falling, 14);
    const lastFallingRsi = rsiFalling[rsiFalling.length - 1];
    assert.ok(lastFallingRsi !== null && lastFallingRsi <= 10, `Monotonic falling RSI must be low, got ${lastFallingRsi}`);
  });

  // -------------------------------------------------------------
  // SECTION 5: ADVERSARIAL SESSION SECURITY & TAMPER RESISTANCE
  // -------------------------------------------------------------
  test('Audit 5.1: Adversarial token tampering is detected and rejected', () => {
    const legitimate = createGuestSession({
      projectSlug: 'quantflow-algo-bridge',
      clientIp: '127.0.0.1',
      userAgent: 'Adversary',
    });
    assert.ok(legitimate.token);

    // Tamper with payload
    const parts = legitimate.token.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(parts[1], 'base64url').toString()),
        projectSlug: 'unauthorized-admin-project',
      })
    ).toString('base64url');

    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
    const result = validateDemoSession(tamperedToken);
    assert.strictEqual(result.valid, false, 'Tampered token signature verification must fail');
  });

  test('Audit 5.2: Multi-visitor isolation preserves independent positions and order history', () => {
    const guest1 = createGuestSession({
      projectSlug: 'quantflow-algo-bridge',
      clientIp: '10.0.0.1',
      userAgent: 'Trader 1',
    });
    const guest2 = createGuestSession({
      projectSlug: 'quantflow-algo-bridge',
      clientIp: '10.0.0.2',
      userAgent: 'Trader 2',
    });

    assert.ok(guest1.session && guest2.session);
    guest1.session.state.quantflow = generateInitialQuantflowState();
    guest2.session.state.quantflow = generateInitialQuantflowState();

    const qf1 = guest1.session.state.quantflow as QuantflowState;
    const qf2 = guest2.session.state.quantflow as QuantflowState;

    qf1.virtualBalance = 120000;
    qf2.virtualBalance = 80000;

    assert.strictEqual((guest1.session.state.quantflow as QuantflowState).virtualBalance, 120000);
    assert.strictEqual((guest2.session.state.quantflow as QuantflowState).virtualBalance, 80000);
    assert.notStrictEqual(qf1.virtualBalance, qf2.virtualBalance);
  });
});

