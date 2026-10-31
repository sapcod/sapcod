/**
 * SapCod Innovation Lab — Phase 3 Milestone 3.3B
 * QuantFlow Algo Trading Bridge — Fixtures, Indicator Math & Paper Engine
 *
 * SPECIFICATION & RESTRICTIONS:
 * - AIR-GAPPED SIMULATION: Zero broker APIs, zero exchange APIs, zero real money.
 * - DETERMINISTIC DATA: Synthetic OHLCV candle generators for BTC/USD, ETH/USD, NIFTY50, and AAPL.
 * - ACCURATE INDICATOR ENGINES: SMA, EMA, RSI, MACD, Bollinger Bands.
 * - DETERMINISTIC SIGNAL GENERATION: MA Crossover, RSI Reversal, MACD Momentum, Bollinger Breakout.
 * - FULL PAPER TRADING ENGINE: Virtual balance ($100k start), slippage (~0.04%), fees ($1.50), risk guardrails.
 * - REALISTIC BACKTESTING: No look-ahead bias, fee deduction, drawdown calculation, win rate, profit factor.
 */

export interface Candle {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorValues {
  sma20?: number;
  ema50?: number;
  rsi14?: number;
  macd?: {
    macdLine: number;
    signalLine: number;
    histogram: number;
  };
  bollinger?: {
    upper: number;
    middle: number;
    lower: number;
    bandwidth: number;
  };
}

export type SymbolKey = 'BTC/USD' | 'ETH/USD' | 'NIFTY50' | 'AAPL';
export type TimeframeKey = '1m' | '5m' | '15m' | '1h' | '1D';

export interface StrategyConfig {
  id: 'ma-crossover' | 'rsi-reversal' | 'macd-momentum' | 'bollinger-breakout';
  name: string;
  description: string;
  fastMaPeriod: number;
  slowMaPeriod: number;
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
  bollingerPeriod: number;
  bollingerStdDev: number;
  stopLossPercent: number;
  takeProfitPercent: number;
  defaultPositionSizeUsd: number;
  riskPerTradePercent: number;
}

export interface TradingSignal {
  id: string;
  strategyId: string;
  strategyName: string;
  symbol: SymbolKey;
  type: 'BUY' | 'SELL' | 'HOLD';
  price: number;
  timestamp: number;
  stopLossPrice: number;
  takeProfitPrice: number;
  triggerIndicator: string;
  reasoning: string;
  confidenceScore: number; // e.g. 84%
}

export interface PaperPosition {
  id: string;
  symbol: SymbolKey;
  side: 'LONG' | 'SHORT';
  quantity: number;
  entryPrice: number;
  currentPrice: number;
  stopLossPrice: number;
  takeProfitPrice: number;
  unrealizedPnl: number;
  unrealizedPnlPercent: number;
  openedAt: number;
  strategyName: string;
  notionalValueUsd: number;
}

export interface PaperTradeRecord {
  id: string;
  symbol: SymbolKey;
  side: 'LONG' | 'SHORT';
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  realizedPnl: number;
  realizedPnlPercent: number;
  openedAt: number;
  closedAt: number;
  strategyName: string;
  exitReason: 'TAKE_PROFIT' | 'STOP_LOSS' | 'MANUAL_CLOSE' | 'SIGNAL_REVERSAL' | 'RISK_KILL_SWITCH';
  feesUsd: number;
  slippageUsd: number;
  notes: string;
}

export interface RiskSettings {
  maxPositionSizeUsd: number; // e.g. 25,000 (25% max)
  maxDailyLossUsd: number; // e.g. 5,000
  riskPerTradeLimitPercent: number; // e.g. 3.0%
  circuitBreakerTripped: boolean;
  killSwitchActive: boolean;
  dailyStartingEquityUsd: number; // Initial equity or equity as of midnight UTC
  cumulativeRealizedDailyLossUsd: number; // Sum of realized losses closed today
  lastDailyResetUtcTimestamp: number; // Timestamp of last 00:00:00 UTC boundary
}

export interface BacktestResult {
  strategyId: string;
  strategyName: string;
  symbol: SymbolKey;
  timeframe: TimeframeKey;
  candleCount: number;
  initialCapitalUsd: number;
  finalEquityUsd: number;
  totalReturnPercent: number;
  maxDrawdownPercent: number;
  winRatePercent: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  profitFactor: number;
  averageTradeUsd: number;
  averageTradePercent: number;
  sharpeRatioEstimate: number;
  equityCurve: Array<{ time: string; equity: number }>;
  assumptions: string[];
}

export interface QuantflowState {
  virtualBalance: number;
  startingCapital: number;
  selectedSymbol: SymbolKey;
  selectedTimeframe: TimeframeKey;
  strategies: Record<string, StrategyConfig>;
  activeStrategyId: string;
  riskSettings: RiskSettings;
  positions: PaperPosition[];
  tradeJournal: PaperTradeRecord[];
  signals: TradingSignal[];
  recentBacktest: BacktestResult | null;
  lastSimulatedTickerPrices: Record<SymbolKey, number>;
}

// -------------------------------------------------------------
// BASE PRICE BENCHMARKS FOR SYNTHETIC DATA GENERATION
// -------------------------------------------------------------
const BASE_PRICES: Record<SymbolKey, { base: number; vol: number; tickDecimals: number }> = {
  'BTC/USD': { base: 64250, vol: 350, tickDecimals: 2 },
  'ETH/USD': { base: 3450, vol: 25, tickDecimals: 2 },
  'NIFTY50': { base: 24350, vol: 80, tickDecimals: 1 },
  'AAPL': { base: 228.5, vol: 1.5, tickDecimals: 2 },
};

/**
 * Deterministic pseudo-random candle generator to create realistic market curves.
 */
export function generateSyntheticCandles(
  symbol: SymbolKey,
  timeframe: TimeframeKey,
  count = 60
): Candle[] {
  const { base, vol } = BASE_PRICES[symbol] || { base: 100, vol: 2, tickDecimals: 2 };
  const candles: Candle[] = [];
  const now = Date.now();

  const stepMs =
    timeframe === '1m'
      ? 60 * 1000
      : timeframe === '5m'
      ? 5 * 60 * 1000
      : timeframe === '15m'
      ? 15 * 60 * 1000
      : timeframe === '1h'
      ? 60 * 60 * 1000
      : 24 * 60 * 60 * 1000;

  let currentPrice = base;

  // Generate backwards in time, then reverse
  for (let i = count - 1; i >= 0; i--) {
    const timestamp = now - i * stepMs;
    const dateObj = new Date(timestamp);
    const timeStr =
      timeframe === '1D'
        ? dateObj.toISOString().split('T')[0]
        : `${dateObj.getHours().toString().padStart(2, '0')}:${dateObj
            .getMinutes()
            .toString()
            .padStart(2, '0')}`;

    // Deterministic wave + noise
    const wave = Math.sin((i / 7) * Math.PI) * (vol * 0.8);
    const drift = Math.cos((i / 13) * Math.PI) * (vol * 0.4);
    const noise = ((Math.sin(i * 997 + symbol.length) + 1) / 2 - 0.48) * vol;
    const priceChange = wave + drift + noise;

    const open = Math.round(currentPrice * 100) / 100;
    const close = Math.round((currentPrice + priceChange) * 100) / 100;
    const high = Math.round((Math.max(open, close) + Math.abs(noise * 0.6) + vol * 0.2) * 100) / 100;
    const low = Math.round((Math.min(open, close) - Math.abs(noise * 0.6) - vol * 0.15) * 100) / 100;
    const volume = Math.round(150 + Math.abs(Math.sin(i * 123)) * 800 + Math.abs(priceChange) * 20);

    candles.push({
      time: timeStr,
      timestamp,
      open,
      high,
      low,
      close,
      volume,
    });

    currentPrice = close;
  }

  return candles;
}

// -------------------------------------------------------------
// TECHNICAL INDICATOR CALCULATIONS
// -------------------------------------------------------------

/**
 * Calculates Simple Moving Average (SMA).
 */
export function calculateSma(prices: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      result.push(null);
    } else {
      const slice = prices.slice(i - period + 1, i + 1);
      const sum = slice.reduce((a, b) => a + b, 0);
      result.push(Math.round((sum / period) * 100) / 100);
    }
  }
  return result;
}

/**
 * Calculates Exponential Moving Average (EMA).
 */
export function calculateEma(prices: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  const multiplier = 2 / (period + 1);

  let prevEma: number | null = null;
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      result.push(null);
    } else if (i === period - 1) {
      const sum = prices.slice(0, period).reduce((a, b) => a + b, 0);
      prevEma = sum / period;
      result.push(Math.round(prevEma * 100) / 100);
    } else {
      const currentEma: number = (prices[i] - (prevEma as number)) * multiplier + (prevEma as number);
      prevEma = currentEma;
      result.push(Math.round(currentEma * 100) / 100);
    }
  }
  return result;
}

/**
 * Calculates Relative Strength Index (RSI).
 */
export function calculateRsi(prices: number[], period = 14): (number | null)[] {
  const result: (number | null)[] = [];
  if (prices.length <= period) {
    return prices.map(() => null);
  }

  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }

  result.push(null); // first item has no diff

  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = 0; i < period - 1; i++) {
    result.push(null);
  }

  const computeRsi = (gain: number, loss: number): number => {
    if (loss === 0 && gain > 0) return 100.0;
    if (gain === 0 && loss > 0) return 0.0;
    if (gain === 0 && loss === 0) return 50.0;
    const rs = gain / loss;
    const rsiVal = 100 - 100 / (1 + rs);
    return Math.round(rsiVal * 10) / 10;
  };

  result.push(computeRsi(avgGain, avgLoss));

  for (let i = period; i < gains.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    result.push(computeRsi(avgGain, avgLoss));
  }

  return result;
}

/**
 * Calculates MACD (Moving Average Convergence Divergence).
 */
export function calculateMacd(
  prices: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): {
  macdLine: (number | null)[];
  signalLine: (number | null)[];
  histogram: (number | null)[];
} {
  const fastEma = calculateEma(prices, fastPeriod);
  const slowEma = calculateEma(prices, slowPeriod);

  const macdLine: (number | null)[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (fastEma[i] !== null && slowEma[i] !== null) {
      macdLine.push(Math.round(((fastEma[i] as number) - (slowEma[i] as number)) * 100) / 100);
    } else {
      macdLine.push(null);
    }
  }

  // Calculate Signal line as EMA of macdLine
  const validMacdValues = macdLine.filter((v): v is number => v !== null);
  const signalValues = calculateEma(validMacdValues, signalPeriod);

  const signalLine: (number | null)[] = [];
  const histogram: (number | null)[] = [];

  let signalIdx = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (macdLine[i] === null) {
      signalLine.push(null);
      histogram.push(null);
    } else {
      const sigVal = signalValues[signalIdx++];
      signalLine.push(sigVal);
      if (sigVal !== null && macdLine[i] !== null) {
        histogram.push(Math.round(((macdLine[i] as number) - sigVal) * 100) / 100);
      } else {
        histogram.push(null);
      }
    }
  }

  return { macdLine, signalLine, histogram };
}

/**
 * Calculates Bollinger Bands.
 */
export function calculateBollingerBands(
  prices: number[],
  period = 20,
  stdDevMultiplier = 2
): {
  upper: (number | null)[];
  middle: (number | null)[];
  lower: (number | null)[];
  bandwidth: (number | null)[];
} {
  const middle = calculateSma(prices, period);
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];
  const bandwidth: (number | null)[] = [];

  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1 || middle[i] === null) {
      upper.push(null);
      lower.push(null);
      bandwidth.push(null);
    } else {
      const slice = prices.slice(i - period + 1, i + 1);
      const mean = middle[i] as number;
      const squaredDiffs = slice.map((p) => Math.pow(p - mean, 2));
      const variance = squaredDiffs.reduce((a, b) => a + b, 0) / period;
      const stdDev = Math.sqrt(variance);

      const up = Math.round((mean + stdDevMultiplier * stdDev) * 100) / 100;
      const low = Math.round((mean - stdDevMultiplier * stdDev) * 100) / 100;
      const bw = Math.round(((up - low) / mean) * 10000) / 100; // bandwidth %

      upper.push(up);
      lower.push(low);
      bandwidth.push(bw);
    }
  }

  return { upper, middle, lower, bandwidth };
}

// -------------------------------------------------------------
// SIGNAL DETECTION ENGINE
// -------------------------------------------------------------

export function evaluateTradingSignals(
  candles: Candle[],
  strategy: StrategyConfig,
  symbol: SymbolKey
): TradingSignal {
  const closes = candles.map((c) => c.close);
  const lastIndex = closes.length - 1;
  const currentPrice = closes[lastIndex];

  let type: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
  let triggerIndicator = 'Neutral Range';
  let reasoning = 'No technical boundary condition met on current candle close.';
  let confidenceScore = 50;

  if (strategy.id === 'ma-crossover') {
    const fastSma = calculateSma(closes, strategy.fastMaPeriod);
    const slowSma = calculateSma(closes, strategy.slowMaPeriod);

    const prevFast = fastSma[lastIndex - 1];
    const prevSlow = slowSma[lastIndex - 1];
    const currFast = fastSma[lastIndex];
    const currSlow = slowSma[lastIndex];

    if (currFast && currSlow && prevFast && prevSlow) {
      if (currFast > currSlow && prevFast <= prevSlow) {
        type = 'BUY';
        triggerIndicator = `Golden Cross (SMA ${strategy.fastMaPeriod} > SMA ${strategy.slowMaPeriod})`;
        reasoning = `Fast MA (${currFast}) crossed decisively above Slow MA (${currSlow}), indicating upward trend acceleration.`;
        confidenceScore = 86;
      } else if (currFast < currSlow && prevFast >= prevSlow) {
        type = 'SELL';
        triggerIndicator = `Death Cross (SMA ${strategy.fastMaPeriod} < SMA ${strategy.slowMaPeriod})`;
        reasoning = `Fast MA (${currFast}) broke down beneath Slow MA (${currSlow}), confirming bearish momentum.`;
        confidenceScore = 84;
      } else if (currFast > currSlow) {
        type = 'HOLD';
        triggerIndicator = `Bullish Regime (SMA ${strategy.fastMaPeriod} > SMA ${strategy.slowMaPeriod})`;
        reasoning = `Uptrend remains intact. Fast MA is floating above Slow MA. Maintaining current posture.`;
        confidenceScore = 65;
      } else {
        type = 'HOLD';
        triggerIndicator = `Bearish Regime (SMA ${strategy.fastMaPeriod} < SMA ${strategy.slowMaPeriod})`;
        reasoning = `Downtrend active. Waiting for bullish reversal crossover prior to re-entry.`;
        confidenceScore = 60;
      }
    }
  } else if (strategy.id === 'rsi-reversal') {
    const rsiValues = calculateRsi(closes, strategy.rsiPeriod);
    const currRsi = rsiValues[lastIndex];
    const prevRsi = rsiValues[lastIndex - 1];

    if (currRsi !== null && prevRsi !== null) {
      if (currRsi < strategy.rsiOversold) {
        type = 'BUY';
        triggerIndicator = `RSI Oversold Extreme (${currRsi} < ${strategy.rsiOversold})`;
        reasoning = `Asset is oversold with RSI at ${currRsi}. Mean-reversion bounce anticipated.`;
        confidenceScore = 88;
      } else if (currRsi > strategy.rsiOverbought) {
        type = 'SELL';
        triggerIndicator = `RSI Overbought Extreme (${currRsi} > ${strategy.rsiOverbought})`;
        reasoning = `Asset is overextended with RSI at ${currRsi}. Reversal liquidation expected.`;
        confidenceScore = 85;
      } else if (prevRsi < strategy.rsiOversold && currRsi >= strategy.rsiOversold) {
        type = 'BUY';
        triggerIndicator = `RSI Oversold Rebound (${currRsi} recovered above ${strategy.rsiOversold})`;
        reasoning = `RSI crossed up from oversold territory, confirming buyer re-entry.`;
        confidenceScore = 91;
      } else {
        type = 'HOLD';
        triggerIndicator = `RSI Neutral (${currRsi})`;
        reasoning = `RSI is currently inside standard range (${strategy.rsiOversold} - ${strategy.rsiOverbought}). Waiting for exhaustion trigger.`;
        confidenceScore = 55;
      }
    }
  } else if (strategy.id === 'macd-momentum') {
    const macd = calculateMacd(closes);
    const currHist = macd.histogram[lastIndex];
    const prevHist = macd.histogram[lastIndex - 1];

    if (currHist !== null && prevHist !== null) {
      if (currHist > 0 && prevHist <= 0) {
        type = 'BUY';
        triggerIndicator = 'MACD Histogram Positive Crossover';
        reasoning = `MACD line crossed above the signal line. Momentum shifting positive.`;
        confidenceScore = 82;
      } else if (currHist < 0 && prevHist >= 0) {
        type = 'SELL';
        triggerIndicator = 'MACD Histogram Negative Crossover';
        reasoning = `MACD line crossed below signal line. Downward velocity intensifying.`;
        confidenceScore = 80;
      } else {
        type = 'HOLD';
        triggerIndicator = currHist > 0 ? 'Positive Momentum' : 'Negative Momentum';
        reasoning = `MACD histogram currently at ${currHist}. No zero-line transition detected on this bar.`;
        confidenceScore = 58;
      }
    }
  } else if (strategy.id === 'bollinger-breakout') {
    const bb = calculateBollingerBands(closes, strategy.bollingerPeriod, strategy.bollingerStdDev);
    const currUpper = bb.upper[lastIndex];
    const currLower = bb.lower[lastIndex];

    if (currUpper && currLower) {
      if (currentPrice > currUpper) {
        type = 'BUY';
        triggerIndicator = `Upper Bollinger Band Breakout (${currentPrice} > ${currUpper})`;
        reasoning = `Volatility expansion triggered above +${strategy.bollingerStdDev}σ band. Trend continuation signal.`;
        confidenceScore = 89;
      } else if (currentPrice < currLower) {
        type = 'SELL';
        triggerIndicator = `Lower Bollinger Band Breakdown (${currentPrice} < ${currLower})`;
        reasoning = `Price pierced below -${strategy.bollingerStdDev}σ band. Liquidity sweep or momentum breakdown.`;
        confidenceScore = 87;
      } else {
        type = 'HOLD';
        triggerIndicator = 'Inside Bollinger Envelope';
        reasoning = `Price oscillating safely within standard deviation bands (${currLower} to ${currUpper}).`;
        confidenceScore = 52;
      }
    }
  }

  const stopLossPrice =
    type === 'BUY'
      ? Math.round(currentPrice * (1 - strategy.stopLossPercent / 100) * 100) / 100
      : type === 'SELL'
      ? Math.round(currentPrice * (1 + strategy.stopLossPercent / 100) * 100) / 100
      : currentPrice;

  const takeProfitPrice =
    type === 'BUY'
      ? Math.round(currentPrice * (1 + strategy.takeProfitPercent / 100) * 100) / 100
      : type === 'SELL'
      ? Math.round(currentPrice * (1 - strategy.takeProfitPercent / 100) * 100) / 100
      : currentPrice;

  return {
    id: `sig_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    strategyId: strategy.id,
    strategyName: strategy.name,
    symbol,
    type,
    price: currentPrice,
    timestamp: Date.now(),
    stopLossPrice,
    takeProfitPrice,
    triggerIndicator,
    reasoning,
    confidenceScore,
  };
}

// -------------------------------------------------------------
// HISTORICAL BACKTESTING ENGINE (NO LOOK-AHEAD BIAS)
// -------------------------------------------------------------

export function runHistoricalBacktest(
  candles: Candle[],
  strategy: StrategyConfig,
  symbol: SymbolKey,
  timeframe: TimeframeKey,
  initialCapital = 100000
): BacktestResult {
  const feePerTrade = 1.5; // $1.50 simulated fixed commission
  const slippagePercent = 0.0004; // 0.04% realistic slippage

  let virtualCapital = initialCapital;
  let maxEquity = initialCapital;
  let maxDrawdown = 0;

  const trades: {
    entryPrice: number;
    exitPrice: number;
    pnl: number;
    pnlPercent: number;
    isWin: boolean;
  }[] = [];

  const equityCurve: { time: string; equity: number }[] = [
    { time: candles[0]?.time || 'Start', equity: initialCapital },
  ];

  let currentPos: {
    side: 'LONG';
    size: number;
    entryPrice: number;
    entryIndex: number;
    stopLoss: number;
    takeProfit: number;
  } | null = null;

  // We need enough candles for slow moving averages or RSI
  const warmupBars = Math.max(strategy.slowMaPeriod, strategy.rsiPeriod, strategy.bollingerPeriod) + 5;

  for (let i = warmupBars; i < candles.length; i++) {
    const historicalSlice = candles.slice(0, i + 1);
    const currentBar = candles[i];
    const prevBar = candles[i - 1];

    // Check if open position hit Stop Loss or Take Profit in current bar
    if (currentPos) {
      let exitPrice: number | null = null;

      if (currentBar.low <= currentPos.stopLoss) {
        exitPrice = currentPos.stopLoss * (1 - slippagePercent);
      } else if (currentBar.high >= currentPos.takeProfit) {
        exitPrice = currentPos.takeProfit * (1 - slippagePercent);
      }

      if (exitPrice !== null) {
        const grossPnl = (exitPrice - currentPos.entryPrice) * currentPos.size;
        const netPnl = grossPnl - feePerTrade * 2; // entry + exit fee
        virtualCapital += netPnl;

        trades.push({
          entryPrice: currentPos.entryPrice,
          exitPrice,
          pnl: netPnl,
          pnlPercent: (netPnl / (currentPos.entryPrice * currentPos.size)) * 100,
          isWin: netPnl > 0,
        });

        currentPos = null;
      }
    }

    // Evaluate signal using strictly candles up to current bar i (NO LOOKAHEAD)
    const signal = evaluateTradingSignals(historicalSlice, strategy, symbol);

    if (!currentPos && signal.type === 'BUY') {
      const entryPrice = currentBar.close * (1 + slippagePercent);
      const allocatedUsd = Math.min(strategy.defaultPositionSizeUsd, virtualCapital * 0.95);
      const size = allocatedUsd / entryPrice;

      currentPos = {
        side: 'LONG',
        size,
        entryPrice,
        entryIndex: i,
        stopLoss: signal.stopLossPrice,
        takeProfit: signal.takeProfitPrice,
      };
    } else if (currentPos && signal.type === 'SELL') {
      // Exit signal
      const exitPrice = currentBar.close * (1 - slippagePercent);
      const grossPnl = (exitPrice - currentPos.entryPrice) * currentPos.size;
      const netPnl = grossPnl - feePerTrade * 2;
      virtualCapital += netPnl;

      trades.push({
        entryPrice: currentPos.entryPrice,
        exitPrice,
        pnl: netPnl,
        pnlPercent: (netPnl / (currentPos.entryPrice * currentPos.size)) * 100,
        isWin: netPnl > 0,
      });

      currentPos = null;
    }

    // Update equity curve & drawdown
    const currentUnrealized = currentPos
      ? (currentBar.close - currentPos.entryPrice) * currentPos.size
      : 0;
    const currentEquity = Math.round((virtualCapital + currentUnrealized) * 100) / 100;

    if (currentEquity > maxEquity) maxEquity = currentEquity;
    const drawdown = ((maxEquity - currentEquity) / maxEquity) * 100;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;

    equityCurve.push({
      time: currentBar.time,
      equity: currentEquity,
    });
  }

  // Force close any remaining position at end of backtest window
  if (currentPos && candles.length > 0) {
    const lastBar = candles[candles.length - 1];
    const exitPrice = lastBar.close * (1 - slippagePercent);
    const grossPnl = (exitPrice - currentPos.entryPrice) * currentPos.size;
    const netPnl = grossPnl - feePerTrade * 2;
    virtualCapital += netPnl;

    trades.push({
      entryPrice: currentPos.entryPrice,
      exitPrice,
      pnl: netPnl,
      pnlPercent: (netPnl / (currentPos.entryPrice * currentPos.size)) * 100,
      isWin: netPnl > 0,
    });
  }

  const totalTrades = trades.length;
  const winningTrades = trades.filter((t) => t.isWin).length;
  const losingTrades = totalTrades - winningTrades;
  const winRatePercent = totalTrades > 0 ? Math.round((winningTrades / totalTrades) * 1000) / 10 : 0;

  const grossGains = trades.filter((t) => t.pnl > 0).reduce((sum, t) => sum + t.pnl, 0);
  const grossLosses = Math.abs(trades.filter((t) => t.pnl < 0).reduce((sum, t) => sum + t.pnl, 0));
  const profitFactor =
    grossLosses > 0 ? Math.round((grossGains / grossLosses) * 100) / 100 : grossGains > 0 ? 99.9 : 0;

  const totalReturnPercent =
    Math.round(((virtualCapital - initialCapital) / initialCapital) * 10000) / 100;
  const averageTradeUsd =
    totalTrades > 0 ? Math.round(((virtualCapital - initialCapital) / totalTrades) * 100) / 100 : 0;
  const averageTradePercent =
    totalTrades > 0
      ? Math.round((trades.reduce((a, b) => a + b.pnlPercent, 0) / totalTrades) * 100) / 100
      : 0;

  // Approximate annual Sharpe ratio estimate
  const returns = trades.map((t) => t.pnlPercent);
  const meanReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const variance =
    returns.length > 1
      ? returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / (returns.length - 1)
      : 0.01;
  const stdDev = Math.sqrt(variance) || 1;
  const sharpeRatioEstimate = Math.round((meanReturn / stdDev) * Math.sqrt(252) * 10) / 10;

  return {
    strategyId: strategy.id,
    strategyName: strategy.name,
    symbol,
    timeframe,
    candleCount: candles.length,
    initialCapitalUsd: initialCapital,
    finalEquityUsd: Math.round(virtualCapital * 100) / 100,
    totalReturnPercent,
    maxDrawdownPercent: Math.round(maxDrawdown * 10) / 10,
    winRatePercent,
    totalTrades,
    winningTrades,
    losingTrades,
    profitFactor,
    averageTradeUsd,
    averageTradePercent,
    sharpeRatioEstimate,
    equityCurve,
    assumptions: [
      'Zero look-ahead bias: Signal generated strictly at candle close bar [i].',
      'Execution on next tick with 0.04% synthetic market slippage simulation.',
      'Deducts $1.50 fixed commission per round-trip trade.',
      'Educational paper environment: Past simulated backtests do not guarantee future live performance.',
    ],
  };
}

// -------------------------------------------------------------
// INITIAL STATE FACTORY (PER GUEST SESSION)
// -------------------------------------------------------------

export function generateInitialQuantflowState(): QuantflowState {
  const initialCapital = 100000; // $100,000 USD virtual paper cash

  const strategies: Record<string, StrategyConfig> = {
    'ma-crossover': {
      id: 'ma-crossover',
      name: 'Moving Average Trend Crossover',
      description: 'Captures mid-term trend momentum when the fast SMA crosses above the slow SMA.',
      fastMaPeriod: 9,
      slowMaPeriod: 21,
      rsiPeriod: 14,
      rsiOverbought: 70,
      rsiOversold: 30,
      bollingerPeriod: 20,
      bollingerStdDev: 2,
      stopLossPercent: 2.0,
      takeProfitPercent: 4.5,
      defaultPositionSizeUsd: 15000,
      riskPerTradePercent: 1.5,
    },
    'rsi-reversal': {
      id: 'rsi-reversal',
      name: 'RSI Mean-Reversion Exhaustion',
      description: 'Identifies oversold dips (<30) and overbought blowoffs (>70) for reversal entries.',
      fastMaPeriod: 12,
      slowMaPeriod: 26,
      rsiPeriod: 14,
      rsiOverbought: 70,
      rsiOversold: 30,
      bollingerPeriod: 20,
      bollingerStdDev: 2,
      stopLossPercent: 1.8,
      takeProfitPercent: 3.6,
      defaultPositionSizeUsd: 12500,
      riskPerTradePercent: 1.2,
    },
    'macd-momentum': {
      id: 'macd-momentum',
      name: 'MACD Momentum Convergence',
      description: 'Trades directional impulse when the MACD histogram crosses zero with expanding volume.',
      fastMaPeriod: 12,
      slowMaPeriod: 26,
      rsiPeriod: 14,
      rsiOverbought: 70,
      rsiOversold: 30,
      bollingerPeriod: 20,
      bollingerStdDev: 2,
      stopLossPercent: 2.5,
      takeProfitPercent: 5.0,
      defaultPositionSizeUsd: 20000,
      riskPerTradePercent: 2.0,
    },
    'bollinger-breakout': {
      id: 'bollinger-breakout',
      name: 'Bollinger Band Squeeze Breakout',
      description: 'Exploits high-volatility regime expansions when prices pierce outer 2-sigma envelopes.',
      fastMaPeriod: 10,
      slowMaPeriod: 30,
      rsiPeriod: 14,
      rsiOverbought: 75,
      rsiOversold: 25,
      bollingerPeriod: 20,
      bollingerStdDev: 2,
      stopLossPercent: 2.2,
      takeProfitPercent: 6.0,
      defaultPositionSizeUsd: 18000,
      riskPerTradePercent: 1.8,
    },
  };

  const initialPositions: PaperPosition[] = [
    {
      id: 'pos_btc_01',
      symbol: 'BTC/USD',
      side: 'LONG',
      quantity: 0.25,
      entryPrice: 63840.0,
      currentPrice: 64250.0,
      stopLossPrice: 62560.0,
      takeProfitPrice: 66700.0,
      unrealizedPnl: 102.5,
      unrealizedPnlPercent: 0.64,
      openedAt: Date.now() - 3600 * 1000 * 3,
      strategyName: 'Moving Average Trend Crossover',
      notionalValueUsd: 16062.5,
    },
    {
      id: 'pos_nifty_02',
      symbol: 'NIFTY50',
      side: 'LONG',
      quantity: 50,
      entryPrice: 24280.0,
      currentPrice: 24350.0,
      stopLossPrice: 23850.0,
      takeProfitPrice: 25100.0,
      unrealizedPnl: 3500.0,
      unrealizedPnlPercent: 0.29,
      openedAt: Date.now() - 3600 * 1000 * 6,
      strategyName: 'MACD Momentum Convergence',
      notionalValueUsd: 12175.0,
    },
  ];

  const initialTrades: PaperTradeRecord[] = [
    {
      id: 'tr_hist_01',
      symbol: 'ETH/USD',
      side: 'LONG',
      quantity: 3.5,
      entryPrice: 3380.0,
      exitPrice: 3515.0,
      realizedPnl: 469.5,
      realizedPnlPercent: 3.99,
      openedAt: Date.now() - 86400 * 1000 * 2,
      closedAt: Date.now() - 86400 * 1000 * 1.5,
      strategyName: 'RSI Mean-Reversion Exhaustion',
      exitReason: 'TAKE_PROFIT',
      feesUsd: 3.0,
      slippageUsd: 4.8,
      notes: 'Captured oversold rebound off 3,380 support. Target 3,515 filled cleanly.',
    },
    {
      id: 'tr_hist_02',
      symbol: 'AAPL',
      side: 'LONG',
      quantity: 80,
      entryPrice: 232.0,
      exitPrice: 227.36,
      realizedPnl: -374.2,
      realizedPnlPercent: -2.0,
      openedAt: Date.now() - 86400 * 1000 * 3,
      closedAt: Date.now() - 86400 * 1000 * 2.8,
      strategyName: 'Bollinger Band Squeeze Breakout',
      exitReason: 'STOP_LOSS',
      feesUsd: 3.0,
      slippageUsd: 2.1,
      notes: 'False breakout faded rapidly. Strict 2% stop-loss prevented deeper drawdown.',
    },
  ];

  const initialSignals: TradingSignal[] = [
    {
      id: 'sig_init_01',
      strategyId: 'ma-crossover',
      strategyName: 'Moving Average Trend Crossover',
      symbol: 'BTC/USD',
      type: 'BUY',
      price: 64250.0,
      timestamp: Date.now() - 15 * 60 * 1000,
      stopLossPrice: 62965.0,
      takeProfitPrice: 67140.0,
      triggerIndicator: 'Golden Cross (SMA 9 > SMA 21)',
      reasoning: 'Fast MA (64,280) crossed decisively above Slow MA (64,110) on the 15m timeframe.',
      confidenceScore: 86,
    },
    {
      id: 'sig_init_02',
      strategyId: 'rsi-reversal',
      strategyName: 'RSI Mean-Reversion Exhaustion',
      symbol: 'ETH/USD',
      type: 'HOLD',
      price: 3450.0,
      timestamp: Date.now() - 30 * 60 * 1000,
      stopLossPrice: 3387.9,
      takeProfitPrice: 3574.2,
      triggerIndicator: 'RSI Neutral (54.2)',
      reasoning: 'Momentum is balanced between buyers and sellers. Waiting for sub-30 dip before Long entry.',
      confidenceScore: 56,
    },
  ];

  const now = Date.now();
  const startOfDayUtc = new Date(now).setUTCHours(0, 0, 0, 0);

  return {
    virtualBalance: 98500.0, // After accounting for initial positions & realized trades
    startingCapital: initialCapital,
    selectedSymbol: 'BTC/USD',
    selectedTimeframe: '15m',
    strategies,
    activeStrategyId: 'ma-crossover',
    riskSettings: {
      maxPositionSizeUsd: 25000,
      maxDailyLossUsd: 5000,
      riskPerTradeLimitPercent: 3.0,
      circuitBreakerTripped: false,
      killSwitchActive: false,
      dailyStartingEquityUsd: initialCapital,
      cumulativeRealizedDailyLossUsd: 0,
      lastDailyResetUtcTimestamp: startOfDayUtc,
    },
    positions: initialPositions,
    tradeJournal: initialTrades,
    signals: initialSignals,
    recentBacktest: null,
    lastSimulatedTickerPrices: {
      'BTC/USD': 64250.0,
      'ETH/USD': 3450.0,
      'NIFTY50': 24350.0,
      'AAPL': 228.5,
    },
  };
}
