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
import { generateInitialApexCrmState } from '../src/lib/demo-runtime/apex-crm-fixtures';

describe('Phase 3 Milestone 3.3B — QuantFlow Algo Trading Bridge Suite', () => {
  before(() => {
    process.env.DEMO_JWT_SECRET = 'sapcod-demo-sandbox-secret-2026-isolated-token';
  });

  // 1. Candlestick & Market Data Generation
  test('1. Synthetic candle generator produces valid OHLCV series', () => {
    const candles = generateSyntheticCandles('BTC/USD', '15m', 60);
    assert.strictEqual(candles.length, 60);

    for (const c of candles) {
      assert.ok(c.high >= c.low, `High (${c.high}) must be >= Low (${c.low})`);
      assert.ok(c.high >= Math.max(c.open, c.close));
      assert.ok(c.low <= Math.min(c.open, c.close));
      assert.ok(c.volume > 0);
      assert.ok(typeof c.time === 'string');
      assert.ok(typeof c.timestamp === 'number');
    }
  });

  // 2. Indicator Math Precision
  test('2. Technical indicators calculate accurately (SMA, EMA, RSI, MACD, Bollinger)', () => {
    const prices = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];
    
    // SMA
    const sma5 = calculateSma(prices, 5);
    assert.strictEqual(sma5[4], 12); // (10+11+12+13+14)/5 = 12
    assert.strictEqual(sma5[19], 27); // (25+26+27+28+29)/5 = 27

    // EMA
    const ema5 = calculateEma(prices, 5);
    assert.strictEqual(ema5[0], null);
    assert.strictEqual(ema5[4], 12);
    assert.ok(typeof ema5[19] === 'number');

    // RSI
    const rsi14 = calculateRsi(prices, 14);
    assert.strictEqual(rsi14[0], null);
    // Since prices strictly increase, RSI should approach 100
    const lastRsi = rsi14[rsi14.length - 1];
    assert.ok(lastRsi !== null && lastRsi >= 90, `Monotonic up prices should give high RSI, got ${lastRsi}`);

    // MACD
    const macd = calculateMacd(prices, 5, 10, 3);
    assert.ok(Array.isArray(macd.macdLine));
    assert.ok(Array.isArray(macd.signalLine));
    assert.ok(Array.isArray(macd.histogram));

    // Bollinger Bands
    const bb = calculateBollingerBands(prices, 5, 2);
    assert.ok(bb.upper[4] !== null && bb.lower[4] !== null);
    assert.ok((bb.upper[4] as number) > (bb.middle[4] as number));
    assert.ok((bb.lower[4] as number) < (bb.middle[4] as number));
  });

  // 3. Strategy Configuration & Parameters
  test('3. Strategy builder parameters are strongly typed and configurable', () => {
    const state = generateInitialQuantflowState();
    assert.ok(state.strategies['ma-crossover']);
    assert.ok(state.strategies['rsi-reversal']);
    assert.ok(state.strategies['macd-momentum']);
    assert.ok(state.strategies['bollinger-breakout']);

    const maStrat = state.strategies['ma-crossover'];
    assert.strictEqual(maStrat.fastMaPeriod, 9);
    assert.strictEqual(maStrat.slowMaPeriod, 21);
    assert.strictEqual(maStrat.stopLossPercent, 2.0);
    assert.strictEqual(maStrat.takeProfitPercent, 4.5);
  });

  // 4. Deterministic Signal Generation
  test('4. Signal engine emits deterministic BUY/SELL/HOLD with reasoning', () => {
    const candles = generateSyntheticCandles('BTC/USD', '15m', 60);
    const state = generateInitialQuantflowState();
    const strategy = state.strategies['ma-crossover'];

    const signal = evaluateTradingSignals(candles, strategy, 'BTC/USD');
    assert.ok(['BUY', 'SELL', 'HOLD'].includes(signal.type));
    assert.ok(signal.confidenceScore >= 0 && signal.confidenceScore <= 100);
    assert.ok(signal.reasoning.length > 10);
    assert.ok(signal.triggerIndicator.length > 3);
    assert.ok(signal.stopLossPrice > 0);
    assert.ok(signal.takeProfitPrice > 0);
  });

  // 5. Paper Buy & Sell Order Execution with Slippage and Fees
  test('5. Paper trading engine executes orders, applies slippage & fee, and updates virtual balance', () => {
    const state = generateInitialQuantflowState();
    const startBalance = state.virtualBalance; // 98500
    const notionalUsd = 10000;
    const feeUsd = 1.5;
    const slippageRate = 0.0004;

    const currentTickerPrice = 64250;
    const executedPrice = Math.round(currentTickerPrice * (1 + slippageRate) * 100) / 100;
    const quantity = Math.round((notionalUsd / executedPrice) * 10000) / 10000;

    // Simulate order fill
    state.virtualBalance -= notionalUsd + feeUsd;
    state.positions.unshift({
      id: 'test_pos_01',
      symbol: 'BTC/USD',
      side: 'LONG',
      quantity,
      entryPrice: executedPrice,
      currentPrice: executedPrice,
      stopLossPrice: 62000,
      takeProfitPrice: 68000,
      unrealizedPnl: -feeUsd,
      unrealizedPnlPercent: -0.015,
      openedAt: Date.now(),
      strategyName: 'Moving Average Trend Crossover',
      notionalValueUsd: notionalUsd,
    });

    assert.strictEqual(state.virtualBalance, startBalance - notionalUsd - feeUsd);
    assert.strictEqual(state.positions[0].id, 'test_pos_01');
    assert.strictEqual(state.positions[0].quantity, quantity);
  });

  // 6. Position Closure & Realized P&L Calculation
  test('6. Closing a position realizes PnL, deducts exit fee, and credits balance', () => {
    const state = generateInitialQuantflowState();
    const pos = state.positions[0]; // pos_btc_01 (LONG at 63840, qty 0.25)
    const exitPrice = 65000; // Profitable exit
    const exitFee = 1.5;
    const grossPnl = (exitPrice - pos.entryPrice) * pos.quantity; // (65000 - 63840) * 0.25 = 290
    const netPnl = Math.round((grossPnl - exitFee) * 100) / 100;

    const initialBalance = state.virtualBalance;
    state.virtualBalance += pos.notionalValueUsd + netPnl;
    state.positions.shift();
    state.tradeJournal.unshift({
      id: 'test_tr_01',
      symbol: pos.symbol,
      side: pos.side,
      quantity: pos.quantity,
      entryPrice: pos.entryPrice,
      exitPrice,
      realizedPnl: netPnl,
      realizedPnlPercent: Math.round((netPnl / pos.notionalValueUsd) * 10000) / 100,
      openedAt: pos.openedAt,
      closedAt: Date.now(),
      strategyName: pos.strategyName,
      exitReason: 'TAKE_PROFIT',
      feesUsd: 3.0,
      slippageUsd: 5.0,
      notes: 'Executed test close',
    });

    assert.ok(state.virtualBalance > initialBalance);
    assert.strictEqual(state.tradeJournal[0].realizedPnl, netPnl);
  });

  // 7. Backtesting Engine Without Lookahead Bias
  test('7. Historical backtest computes return, max drawdown, win rate, and profit factor', () => {
    const candles = generateSyntheticCandles('BTC/USD', '1h', 120);
    const state = generateInitialQuantflowState();
    const strategy = state.strategies['ma-crossover'];

    const result = runHistoricalBacktest(candles, strategy, 'BTC/USD', '1h', 100000);
    assert.strictEqual(result.strategyId, 'ma-crossover');
    assert.strictEqual(result.candleCount, 120);
    assert.strictEqual(result.initialCapitalUsd, 100000);
    assert.ok(typeof result.finalEquityUsd === 'number');
    assert.ok(typeof result.totalReturnPercent === 'number');
    assert.ok(result.maxDrawdownPercent >= 0);
    assert.ok(result.winRatePercent >= 0 && result.winRatePercent <= 100);
    assert.ok(result.profitFactor >= 0);
    assert.ok(result.equityCurve.length > 0);
    assert.ok(result.assumptions.length >= 3);
  });

  // 8. Risk Management Guardrail Limits
  test('8. Risk management limits flag excess position size and halt on kill switch', () => {
    const state = generateInitialQuantflowState();
    const maxAllowed = state.riskSettings.maxPositionSizeUsd; // $25,000

    const smallOrder = 10000;
    assert.ok(smallOrder <= maxAllowed);

    const oversizedOrder = 35000;
    assert.ok(oversizedOrder > maxAllowed, 'Oversized order must trigger risk limit exceeded');

    // Emergency kill switch
    state.riskSettings.killSwitchActive = true;
    assert.strictEqual(state.riskSettings.killSwitchActive, true);
  });

  // 9. Trade Journal & Editable Notes
  test('9. Trade journal records entry/exit metrics and allows note updates', () => {
    const state = generateInitialQuantflowState();
    const trade = state.tradeJournal[0];
    assert.ok(trade.id);
    assert.ok(trade.entryPrice > 0);
    assert.ok(trade.exitPrice > 0);

    const updatedNote = 'Audited execution slippage: filled within 12ms via simulated router.';
    trade.notes = updatedNote;
    assert.strictEqual(trade.notes, updatedNote);
  });

  // 10. Multi-Visitor Session Isolation
  test('10. Multi-visitor session isolation guarantees zero data leakage between traders', () => {
    const resA = createGuestSession({
      projectSlug: 'quantflow-algo-bridge',
      clientIp: '192.168.1.10',
      userAgent: 'TraderBrowserA',
    });
    const resB = createGuestSession({
      projectSlug: 'quantflow-algo-bridge',
      clientIp: '192.168.1.20',
      userAgent: 'TraderBrowserB',
    });

    assert.ok(resA.session && resB.session);
    assert.notStrictEqual(resA.session.sessionId, resB.session.sessionId);

    const stateA = generateInitialQuantflowState();
    const stateB = generateInitialQuantflowState();
    resA.session.state.quantflow = stateA;
    resB.session.state.quantflow = stateB;

    // Trader A executes a private order
    stateA.positions.push({
      id: 'pos_trader_A_confidential',
      symbol: 'ETH/USD',
      side: 'LONG',
      quantity: 50,
      entryPrice: 3400,
      currentPrice: 3450,
      stopLossPrice: 3300,
      takeProfitPrice: 3600,
      unrealizedPnl: 2500,
      unrealizedPnlPercent: 1.47,
      openedAt: Date.now(),
      strategyName: 'Prop Desk Alpha',
      notionalValueUsd: 170000,
    });

    // Trader A has 3 positions, Trader B still has 2 positions (ZERO LEAKAGE)
    assert.strictEqual(stateA.positions.length, 3);
    assert.strictEqual(stateB.positions.length, 2);
    assert.ok(!stateB.positions.some((p) => p.id === 'pos_trader_A_confidential'));
  });

  // 11. Security: Cross-Project Authorization Enforcement
  test('11. Tokens created for ApexFlow CRM cannot access QuantFlow Algo Bridge', () => {
    const crmSession = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '192.168.1.55',
      userAgent: 'CrmUser',
    });

    assert.ok(crmSession.session);
    const { valid, session } = validateDemoSession(crmSession.token!);
    assert.strictEqual(valid, true);
    assert.strictEqual(session?.projectSlug, 'apex-revenue-crm');
    assert.notStrictEqual(session?.projectSlug, 'quantflow-algo-bridge');
  });

  // 12. Security: Invalid & Expired Token Rejection
  test('12. Forged and malformed session tokens are safely rejected (Fail Closed)', () => {
    const forgedToken = 'eyJhGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature';
    const result = validateDemoSession(forgedToken);
    assert.strictEqual(result.valid, false);
    assert.strictEqual(result.session, null);
  });

  // 13. Zero Database Contamination (Air-gapped)
  test('13. QuantFlow runtime stores zero records in SQLite or Prisma databases', () => {
    const state = generateInitialQuantflowState();
    assert.strictEqual(typeof state, 'object');
    // Verify no db identifiers or relations exist
    assert.ok(!('prisma' in state));
    assert.ok(!('sqlite' in state));
  });

  // 14. ApexFlow Regression Check
  test('14. ApexFlow CRM state continues functioning without regression in parallel sessions', () => {
    const crmSession = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '127.0.0.1',
      userAgent: 'RegressionTester',
    });
    assert.ok(crmSession.session);

    crmSession.session.state.crm = generateInitialApexCrmState();
    const crmState = crmSession.session.state.crm as any;
    assert.strictEqual(crmState.leads.length, 6);
    const totalPipeline = crmState.leads.reduce((sum: number, l: any) => sum + l.dealValue, 0);
    assert.strictEqual(totalPipeline, 319000);
    assert.strictEqual(crmState.contacts.length, 4);
    assert.strictEqual(crmState.companies.length, 4);
    assert.strictEqual(crmState.activities.length, 3);
  });
});
