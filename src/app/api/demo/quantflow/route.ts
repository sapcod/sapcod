import { NextRequest, NextResponse } from 'next/server';
import {
  validateDemoSession,
  DEMO_COOKIE_NAME,
} from '@/lib/demo-runtime/session-manager';
import {
  QuantflowState,
  generateInitialQuantflowState,
  generateSyntheticCandles,
  calculateSma,
  calculateEma,
  calculateRsi,
  calculateMacd,
  calculateBollingerBands,
  evaluateTradingSignals,
  runHistoricalBacktest,
  SymbolKey,
  TimeframeKey,
  PaperPosition,
  PaperTradeRecord,
} from '@/lib/demo-runtime/quantflow-fixtures';

/**
 * SapCod Innovation Lab — Phase 3.3B
 * QuantFlow Algo Trading Bridge Data Controller
 *
 * SECURITY INVARIANTS:
 * - Requires a valid, non-expired, non-revoked `sapcod_demo_session` cookie.
 * - Restricts access to sessions initialized for `quantflow-algo-bridge`.
 * - AIR-GAPPED SIMULATION: Zero database calls, zero real brokers, zero real order execution.
 */

function getQuantflowSession(req: NextRequest) {
  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;
  if (!token) return { error: 'UNAUTHORIZED_DEMO_SESSION', status: 401 };

  const { valid, session, error } = validateDemoSession(token);
  if (!valid || !session) return { error: error || 'SESSION_EXPIRED', status: 401 };

  if (session.projectSlug !== 'quantflow-algo-bridge') {
    return {
      error: 'PROJECT_UNAUTHORIZED: Token does not match QuantFlow Algo Trading Bridge',
      status: 403,
    };
  }

  return { session };
}

export async function GET(req: NextRequest) {
  const auth = getQuantflowSession(req);
  if ('error' in auth && auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { session } = auth;
  if (!session) return NextResponse.json({ error: 'SESSION_MISSING' }, { status: 401 });

  // Initialize QuantFlow state if absent
  if (!session.state.quantflow) {
    session.state.quantflow = generateInitialQuantflowState();
  }

  const state = session.state.quantflow as QuantflowState;

  // Query params for dynamic candles/indicators feed
  const url = new URL(req.url);
  const symbol = (url.searchParams.get('symbol') as SymbolKey) || state.selectedSymbol || 'BTC/USD';
  const timeframe = (url.searchParams.get('timeframe') as TimeframeKey) || state.selectedTimeframe || '15m';

  const candles = generateSyntheticCandles(symbol, timeframe, 60);
  const closes = candles.map((c) => c.close);

  const indicators = {
    sma20: calculateSma(closes, 20),
    ema50: calculateEma(closes, 50),
    rsi14: calculateRsi(closes, 14),
    macd: calculateMacd(closes),
    bollinger: calculateBollingerBands(closes, 20, 2),
  };

  // Update latest ticker price in state
  if (candles.length > 0) {
    const latestClose = candles[candles.length - 1].close;
    state.lastSimulatedTickerPrices[symbol] = latestClose;

    // Recalculate unrealized P&L for open positions of this symbol
    state.positions = state.positions.map((pos) => {
      if (pos.symbol === symbol) {
        const diff = pos.side === 'LONG' ? latestClose - pos.entryPrice : pos.entryPrice - latestClose;
        const unrealizedPnl = Math.round(diff * pos.quantity * 100) / 100;
        const unrealizedPnlPercent =
          Math.round((unrealizedPnl / (pos.entryPrice * pos.quantity)) * 10000) / 100;
        return {
          ...pos,
          currentPrice: latestClose,
          unrealizedPnl,
          unrealizedPnlPercent,
          notionalValueUsd: Math.round(pos.quantity * latestClose * 100) / 100,
        };
      }
      return pos;
    });
  }

  return NextResponse.json({
    success: true,
    sessionId: session.sessionId,
    quantflow: state,
    candles,
    indicators,
    disclaimer: 'SIMULATED TRADING ENVIRONMENT — NO REAL MONEY OR LIVE BROKER ORDERS.',
  });
}

export async function POST(req: NextRequest) {
  const auth = getQuantflowSession(req);
  if ('error' in auth && auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { session } = auth;
  if (!session) return NextResponse.json({ error: 'SESSION_MISSING' }, { status: 401 });

  if (!session.state.quantflow) {
    session.state.quantflow = generateInitialQuantflowState();
  }

  const state = session.state.quantflow as QuantflowState;

  let body: {
    action:
      | 'EXECUTE_PAPER_ORDER'
      | 'CLOSE_POSITION'
      | 'UPDATE_STRATEGY_CONFIG'
      | 'GENERATE_SIGNAL'
      | 'RUN_BACKTEST'
      | 'UPDATE_JOURNAL_NOTE'
      | 'UPDATE_RISK_SETTINGS'
      | 'RESET_DEMO_ACCOUNT';
    payload: any;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON_BODY' }, { status: 400 });
  }

  const { action, payload } = body;

  switch (action) {
    case 'EXECUTE_PAPER_ORDER': {
      const {
        symbol = 'BTC/USD',
        side = 'LONG',
        notionalUsd = 10000,
        stopLossPercent = 2.0,
        takeProfitPercent = 4.0,
        strategyName = 'Manual Trader Execution',
      } = payload;

      // 0. Input validation
      if (typeof notionalUsd !== 'number' || !Number.isFinite(notionalUsd) || notionalUsd <= 0) {
        return NextResponse.json(
          { error: 'INVALID_ORDER_SIZE: Order size must be a positive finite number.' },
          { status: 400 }
        );
      }

      // Check daily UTC reset boundary (00:00:00 UTC)
      const now = Date.now();
      const startOfDayUtc = new Date(now).setUTCHours(0, 0, 0, 0);
      if (
        !state.riskSettings.lastDailyResetUtcTimestamp ||
        state.riskSettings.lastDailyResetUtcTimestamp < startOfDayUtc
      ) {
        state.riskSettings.lastDailyResetUtcTimestamp = startOfDayUtc;
        state.riskSettings.cumulativeRealizedDailyLossUsd = 0;
        state.riskSettings.circuitBreakerTripped = false;
      }

      // 1. Guardrail checks
      if (state.riskSettings.killSwitchActive) {
        return NextResponse.json(
          {
            error: 'RISK_GUARDRAIL_BLOCKED: Emergency kill-switch is active. No orders permitted.',
          },
          { status: 400 }
        );
      }

      if (state.riskSettings.circuitBreakerTripped) {
        return NextResponse.json(
          {
            error: `RISK_GUARDRAIL_BLOCKED: Maximum daily drawdown ($${state.riskSettings.maxDailyLossUsd.toLocaleString()}) reached. Circuit breaker is tripped until next 00:00 UTC reset.`,
          },
          { status: 400 }
        );
      }

      // Dynamic position sizing: min($25,000, 25% of current equity)
      const totalUnrealized = state.positions.reduce((acc, pos) => {
        const price = state.lastSimulatedTickerPrices[pos.symbol] || pos.currentPrice;
        const diff = pos.side === 'LONG' ? price - pos.entryPrice : pos.entryPrice - price;
        return acc + diff * pos.quantity;
      }, 0);
      const currentEquity = Math.max(0, state.virtualBalance + totalUnrealized);
      const maxAllowedNotional = Math.min(
        state.riskSettings.maxPositionSizeUsd,
        Math.round(currentEquity * 0.25 * 100) / 100
      );

      if (notionalUsd > maxAllowedNotional) {
        return NextResponse.json(
          {
            error: `RISK_LIMIT_EXCEEDED: Requested notional size ($${notionalUsd.toLocaleString()}) exceeds dynamic position limit ($${maxAllowedNotional.toLocaleString()} = min($25k, 25% equity)).`,
          },
          { status: 400 }
        );
      }

      if (notionalUsd > state.virtualBalance) {
        return NextResponse.json(
          {
            error: `INSUFFICIENT_VIRTUAL_FUNDS: Available virtual balance is $${state.virtualBalance.toLocaleString()}, cannot allocate $${notionalUsd.toLocaleString()}.`,
          },
          { status: 400 }
        );
      }

      const currentTickerPrice = state.lastSimulatedTickerPrices[symbol as SymbolKey] || 64250;
      const slippageRate = 0.0004; // 0.04% simulated slippage
      const slippageUsd = Math.round(notionalUsd * slippageRate * 100) / 100;
      const feeUsd = 1.5; // $1.50 fixed simulated commission

      const executedPrice =
        side === 'LONG'
          ? Math.round(currentTickerPrice * (1 + slippageRate) * 100) / 100
          : Math.round(currentTickerPrice * (1 - slippageRate) * 100) / 100;

      const quantity = Math.round((notionalUsd / executedPrice) * 10000) / 10000;

      const stopLossPrice =
        side === 'LONG'
          ? Math.round(executedPrice * (1 - stopLossPercent / 100) * 100) / 100
          : Math.round(executedPrice * (1 + stopLossPercent / 100) * 100) / 100;

      const takeProfitPrice =
        side === 'LONG'
          ? Math.round(executedPrice * (1 + takeProfitPercent / 100) * 100) / 100
          : Math.round(executedPrice * (1 - takeProfitPercent / 100) * 100) / 100;

      const newPosition: PaperPosition = {
        id: `pos_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        symbol: symbol as SymbolKey,
        side,
        quantity,
        entryPrice: executedPrice,
        currentPrice: executedPrice,
        stopLossPrice,
        takeProfitPrice,
        unrealizedPnl: -feeUsd, // immediately reflects trade fee
        unrealizedPnlPercent: -Math.round((feeUsd / notionalUsd) * 10000) / 100,
        openedAt: Date.now(),
        strategyName,
        notionalValueUsd: notionalUsd,
      };

      state.virtualBalance = Math.round((state.virtualBalance - notionalUsd - feeUsd) * 100) / 100;
      state.positions.unshift(newPosition);

      // Record in Universal Outbox
      session.simulatedOutbox.push({
        id: `out_trade_${Date.now()}`,
        type: 'trade',
        title: `Simulated Order Filled: ${side} ${quantity} ${symbol}`,
        payload: {
          symbol,
          side,
          quantity,
          executedPrice,
          notionalUsd,
          slippageUsd,
          feeUsd,
          stopLossPrice,
          takeProfitPrice,
          brokerRouter: 'QuantFlow Institutional Router (Simulated Broker Bridge)',
          disclaimer: 'SIMULATED ORDER ONLY — NO REAL MONEY EXECUTED',
        },
        timestamp: Date.now(),
      });

      return NextResponse.json({
        success: true,
        action: 'EXECUTE_PAPER_ORDER',
        position: newPosition,
        virtualBalance: state.virtualBalance,
      });
    }

    case 'CLOSE_POSITION': {
      const { positionId, exitReason = 'MANUAL_CLOSE' } = payload;
      const posIndex = state.positions.findIndex((p) => p.id === positionId);
      if (posIndex === -1) {
        return NextResponse.json({ error: 'POSITION_NOT_FOUND' }, { status: 404 });
      }

      const pos = state.positions[posIndex];
      const currentPrice = state.lastSimulatedTickerPrices[pos.symbol] || pos.entryPrice;
      const slippageRate = 0.0004;
      const slippageUsd = Math.round(pos.notionalValueUsd * slippageRate * 100) / 100;
      const exitPrice =
        pos.side === 'LONG'
          ? Math.round(currentPrice * (1 - slippageRate) * 100) / 100
          : Math.round(currentPrice * (1 + slippageRate) * 100) / 100;

      const exitFee = 1.5;
      const grossPnl =
        pos.side === 'LONG'
          ? (exitPrice - pos.entryPrice) * pos.quantity
          : (pos.entryPrice - exitPrice) * pos.quantity;
      const realizedPnl = Math.round((grossPnl - exitFee) * 100) / 100;
      const realizedPnlPercent =
        Math.round((realizedPnl / (pos.entryPrice * pos.quantity)) * 10000) / 100;

      const tradeRecord: PaperTradeRecord = {
        id: `tr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        symbol: pos.symbol,
        side: pos.side,
        quantity: pos.quantity,
        entryPrice: pos.entryPrice,
        exitPrice,
        realizedPnl,
        realizedPnlPercent,
        openedAt: pos.openedAt,
        closedAt: Date.now(),
        strategyName: pos.strategyName,
        exitReason,
        feesUsd: 3.0,
        slippageUsd: slippageUsd * 2,
        notes: `Simulated exit at ${exitPrice} via ${exitReason}. Gross PnL: $${grossPnl.toFixed(2)}.`,
      };

      // Return principal + realized PnL back to virtual balance
      state.virtualBalance =
        Math.round((state.virtualBalance + pos.notionalValueUsd + realizedPnl) * 100) / 100;
      state.positions.splice(posIndex, 1);
      state.tradeJournal.unshift(tradeRecord);

      // Auto-trip circuit breaker if cumulative daily realized losses exceed limit
      if (realizedPnl < 0) {
        state.riskSettings.cumulativeRealizedDailyLossUsd =
          Math.round(
            (state.riskSettings.cumulativeRealizedDailyLossUsd + Math.abs(realizedPnl)) * 100
          ) / 100;

        if (
          state.riskSettings.cumulativeRealizedDailyLossUsd >=
          state.riskSettings.maxDailyLossUsd
        ) {
          state.riskSettings.circuitBreakerTripped = true;
          session.simulatedOutbox.push({
            id: `out_breaker_${Date.now()}`,
            type: 'trade',
            title: `RISK CIRCUIT BREAKER TRIPPED: Max Daily Loss ($${state.riskSettings.maxDailyLossUsd.toLocaleString()}) Exceeded`,
            payload: {
              cumulativeLossUsd: state.riskSettings.cumulativeRealizedDailyLossUsd,
              maxDailyLossUsd: state.riskSettings.maxDailyLossUsd,
              status: 'AUTOMATED_ORDERS_FROZEN',
              resetAtUtc: new Date(
                (state.riskSettings.lastDailyResetUtcTimestamp || Date.now()) + 86400000
              ).toISOString(),
              disclaimer: 'SIMULATED RISK PROTECTION — NEW ORDERS BLOCKED UNTIL UTC MIDNIGHT',
            },
            timestamp: Date.now(),
          });
        }
      }

      // Record in Universal Outbox
      session.simulatedOutbox.push({
        id: `out_close_${Date.now()}`,
        type: 'trade',
        title: `Simulated Position Closed: ${pos.side} ${pos.symbol} ($${realizedPnl > 0 ? '+' : ''}${realizedPnl})`,
        payload: {
          symbol: pos.symbol,
          entryPrice: pos.entryPrice,
          exitPrice,
          realizedPnl,
          realizedPnlPercent: `${realizedPnlPercent}%`,
          exitReason,
          disclaimer: 'SIMULATED ORDER ONLY — NO REAL MONEY EXECUTED',
        },
        timestamp: Date.now(),
      });

      return NextResponse.json({
        success: true,
        action: 'CLOSE_POSITION',
        closedTrade: tradeRecord,
        virtualBalance: state.virtualBalance,
      });
    }

    case 'UPDATE_STRATEGY_CONFIG': {
      const { strategyId, updates } = payload;
      if (!state.strategies[strategyId]) {
        return NextResponse.json({ error: 'STRATEGY_NOT_FOUND' }, { status: 404 });
      }

      state.strategies[strategyId] = {
        ...state.strategies[strategyId],
        ...updates,
      };

      return NextResponse.json({
        success: true,
        action: 'UPDATE_STRATEGY_CONFIG',
        strategy: state.strategies[strategyId],
      });
    }

    case 'GENERATE_SIGNAL': {
      const { strategyId = 'ma-crossover', symbol = 'BTC/USD', timeframe = '15m' } = payload;
      const strategy = state.strategies[strategyId] || state.strategies['ma-crossover'];
      const candles = generateSyntheticCandles(symbol, timeframe, 60);
      const signal = evaluateTradingSignals(candles, strategy, symbol);

      state.signals.unshift(signal);
      if (state.signals.length > 20) state.signals.pop();

      return NextResponse.json({
        success: true,
        action: 'GENERATE_SIGNAL',
        signal,
      });
    }

    case 'RUN_BACKTEST': {
      const {
        strategyId = 'ma-crossover',
        symbol = 'BTC/USD',
        timeframe = '1h',
        initialCapital = 100000,
        candleCount = 120,
      } = payload;

      const strategy = state.strategies[strategyId] || state.strategies['ma-crossover'];
      const candles = generateSyntheticCandles(symbol, timeframe, candleCount);
      const backtestResult = runHistoricalBacktest(
        candles,
        strategy,
        symbol,
        timeframe,
        initialCapital
      );

      state.recentBacktest = backtestResult;

      return NextResponse.json({
        success: true,
        action: 'RUN_BACKTEST',
        backtest: backtestResult,
      });
    }

    case 'UPDATE_JOURNAL_NOTE': {
      const { tradeId, note } = payload;
      const trade = state.tradeJournal.find((t) => t.id === tradeId);
      if (!trade) {
        return NextResponse.json({ error: 'TRADE_RECORD_NOT_FOUND' }, { status: 404 });
      }
      trade.notes = String(note).slice(0, 500);

      return NextResponse.json({
        success: true,
        action: 'UPDATE_JOURNAL_NOTE',
        trade,
      });
    }

    case 'UPDATE_RISK_SETTINGS': {
      const { updates } = payload;
      state.riskSettings = {
        ...state.riskSettings,
        ...updates,
      };

      return NextResponse.json({
        success: true,
        action: 'UPDATE_RISK_SETTINGS',
        riskSettings: state.riskSettings,
      });
    }

    case 'RESET_DEMO_ACCOUNT': {
      session.state.quantflow = generateInitialQuantflowState();
      return NextResponse.json({
        success: true,
        action: 'RESET_DEMO_ACCOUNT',
        quantflow: session.state.quantflow,
      });
    }

    default:
      return NextResponse.json({ error: 'UNKNOWN_ACTION' }, { status: 400 });
  }
}
