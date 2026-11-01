'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  QuantflowState,
  generateInitialQuantflowState,
  Candle,
  SymbolKey,
  TimeframeKey,
  generateSyntheticCandles,
  calculateSma,
  calculateEma,
  calculateRsi,
  calculateMacd,
  calculateBollingerBands,
  PaperPosition,
  PaperTradeRecord,
  TradingSignal,
  BacktestResult,
} from '@/lib/demo-runtime/quantflow-fixtures';
import '@/styles/quantflow.css';

interface QuantflowTradingAppProps {
  initialQuantflowState?: QuantflowState;
  onSimulateOutboxUpdate?: () => void;
}

export default function QuantflowTradingApp({
  initialQuantflowState,
  onSimulateOutboxUpdate,
}: QuantflowTradingAppProps) {
  const [state, setState] = useState<QuantflowState>(() => initialQuantflowState || generateInitialQuantflowState());
  const [activeTab, setActiveTab] = useState<'terminal' | 'strategies' | 'backtest' | 'risk' | 'journal'>('terminal');

  // Chart Controls
  const [selectedSymbol, setSelectedSymbol] = useState<SymbolKey>(state.selectedSymbol || 'BTC/USD');
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeKey>(state.selectedTimeframe || '15m');
  const [candles, setCandles] = useState<Candle[]>(() => generateSyntheticCandles(selectedSymbol, selectedTimeframe, 60));
  const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);

  // Indicator Toggles
  const [showSma20, setShowSma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showBollinger, setShowBollinger] = useState(false);
  const [showRsiSubchart, setShowRsiSubchart] = useState(true);
  const [showMacdSubchart, setShowMacdSubchart] = useState(false);

  // Order Placement Form
  const [orderSide, setOrderSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [orderNotionalUsd, setOrderNotionalUsd] = useState<number>(10000);
  const [orderSlPercent, setOrderSlPercent] = useState<number>(2.0);
  const [orderTpPercent, setOrderTpPercent] = useState<number>(4.0);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Strategy Builder & Live Signal
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>(state.activeStrategyId || 'ma-crossover');
  const [isGeneratingSignal, setIsGeneratingSignal] = useState(false);

  // Backtester Controls
  const [btStrategyId, setBtStrategyId] = useState<string>('ma-crossover');
  const [btSymbol, setBtSymbol] = useState<SymbolKey>('BTC/USD');
  const [btTimeframe, setBtTimeframe] = useState<TimeframeKey>('1h');
  const [btCapital, setBtCapital] = useState<number>(100000);
  const [isRunningBacktest, setIsRunningBacktest] = useState(false);

  // Journal Inline Notes
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [tempNoteText, setTempNoteText] = useState<string>('');

  // Re-generate / fetch candles when symbol or timeframe changes
  useEffect(() => {
    const freshCandles = generateSyntheticCandles(selectedSymbol, selectedTimeframe, 60);
    setCandles(freshCandles);
    if (freshCandles.length > 0) {
      setHoveredCandle(freshCandles[freshCandles.length - 1]);
    }
  }, [selectedSymbol, selectedTimeframe]);

  // Derived Indicators for current candle set
  const closes = useMemo(() => candles.map((c) => c.close), [candles]);
  const sma20 = useMemo(() => (showSma20 ? calculateSma(closes, 20) : []), [closes, showSma20]);
  const ema50 = useMemo(() => (showEma50 ? calculateEma(closes, 50) : []), [closes, showEma50]);
  const bollinger = useMemo(() => (showBollinger ? calculateBollingerBands(closes, 20, 2) : null), [closes, showBollinger]);
  const rsi14 = useMemo(() => (showRsiSubchart ? calculateRsi(closes, 14) : []), [closes, showRsiSubchart]);
  const macd = useMemo(() => (showMacdSubchart ? calculateMacd(closes) : null), [closes, showMacdSubchart]);

  const currentPrice = candles.length > 0 ? candles[candles.length - 1].close : 64250;

  // Derived Metrics
  const totalUnrealizedPnl = useMemo(() => {
    return state.positions.reduce((acc, pos) => {
      const price = pos.symbol === selectedSymbol ? currentPrice : pos.currentPrice;
      const diff = pos.side === 'LONG' ? price - pos.entryPrice : pos.entryPrice - price;
      return acc + diff * pos.quantity;
    }, 0);
  }, [state.positions, selectedSymbol, currentPrice]);

  const totalRealizedPnl = useMemo(() => {
    return state.tradeJournal.reduce((acc, t) => acc + t.realizedPnl, 0);
  }, [state.tradeJournal]);

  const portfolioEquity = Math.round((state.virtualBalance + totalUnrealizedPnl) * 100) / 100;

  const totalTradesCount = state.tradeJournal.length;
  const winningTradesCount = state.tradeJournal.filter((t) => t.realizedPnl > 0).length;
  const winRatePercent = totalTradesCount > 0 ? Math.round((winningTradesCount / totalTradesCount) * 1000) / 10 : 0;

  const totalExposureUsd = state.positions.reduce((acc, p) => acc + p.notionalValueUsd, 0);
  const exposurePercent = portfolioEquity > 0 ? Math.round((totalExposureUsd / portfolioEquity) * 1000) / 10 : 0;

  // Dynamic Position Limit: min($25,000, 25% of current equity)
  const dynamicMaxPositionSize = useMemo(() => {
    return Math.min(
      state.riskSettings.maxPositionSizeUsd,
      Math.max(1000, Math.round(portfolioEquity * 0.25 * 100) / 100)
    );
  }, [state.riskSettings.maxPositionSizeUsd, portfolioEquity]);

  // -------------------------------------------------------------
  // ACTIONS: Paper Order Execution
  // -------------------------------------------------------------
  async function handleExecuteOrder() {
    setIsSubmittingOrder(true);
    setOrderMessage(null);

    try {
      const res = await fetch('/api/demo/quantflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'EXECUTE_PAPER_ORDER',
          payload: {
            symbol: selectedSymbol,
            side: orderSide,
            notionalUsd: orderNotionalUsd,
            stopLossPercent: orderSlPercent,
            takeProfitPercent: orderTpPercent,
            strategyName: state.strategies[selectedStrategyId]?.name || 'Manual Terminal Execution',
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setOrderMessage({ text: data.error || 'Failed to execute simulated order', type: 'error' });
      } else {
        setOrderMessage({
          text: `Simulated ${orderSide} filled for ${selectedSymbol} at $${data.position.entryPrice.toLocaleString()}!`,
          type: 'success',
        });
        setState((prev) => ({
          ...prev,
          virtualBalance: data.virtualBalance,
          positions: [data.position, ...prev.positions],
        }));
        if (onSimulateOutboxUpdate) onSimulateOutboxUpdate();
      }
    } catch (err: any) {
      setOrderMessage({ text: err.message || 'Network error', type: 'error' });
    } finally {
      setIsSubmittingOrder(false);
    }
  }

  // -------------------------------------------------------------
  // ACTIONS: Close Position
  // -------------------------------------------------------------
  async function handleClosePosition(positionId: string) {
    try {
      const res = await fetch('/api/demo/quantflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CLOSE_POSITION',
          payload: { positionId, exitReason: 'MANUAL_CLOSE' },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setState((prev) => ({
          ...prev,
          virtualBalance: data.virtualBalance,
          positions: prev.positions.filter((p) => p.id !== positionId),
          tradeJournal: [data.closedTrade, ...prev.tradeJournal],
        }));
        if (onSimulateOutboxUpdate) onSimulateOutboxUpdate();
      }
    } catch (err) {
      console.error(err);
    }
  }

  // -------------------------------------------------------------
  // ACTIONS: Generate Simulated Signal
  // -------------------------------------------------------------
  async function handleGenerateSignal() {
    setIsGeneratingSignal(true);
    try {
      const res = await fetch('/api/demo/quantflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'GENERATE_SIGNAL',
          payload: {
            strategyId: selectedStrategyId,
            symbol: selectedSymbol,
            timeframe: selectedTimeframe,
          },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setState((prev) => ({
          ...prev,
          signals: [data.signal, ...prev.signals],
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingSignal(false);
    }
  }

  // -------------------------------------------------------------
  // ACTIONS: Run Backtest
  // -------------------------------------------------------------
  async function handleRunBacktest() {
    setIsRunningBacktest(true);
    try {
      const res = await fetch('/api/demo/quantflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'RUN_BACKTEST',
          payload: {
            strategyId: btStrategyId,
            symbol: btSymbol,
            timeframe: btTimeframe,
            initialCapital: btCapital,
            candleCount: 120,
          },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setState((prev) => ({
          ...prev,
          recentBacktest: data.backtest,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningBacktest(false);
    }
  }

  // -------------------------------------------------------------
  // ACTIONS: Save Journal Note
  // -------------------------------------------------------------
  async function handleSaveNote(tradeId: string) {
    try {
      const res = await fetch('/api/demo/quantflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_JOURNAL_NOTE',
          payload: { tradeId, note: tempNoteText },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setState((prev) => ({
          ...prev,
          tradeJournal: prev.tradeJournal.map((t) => (t.id === tradeId ? { ...t, notes: tempNoteText } : t)),
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEditingNoteId(null);
    }
  }

  // -------------------------------------------------------------
  // ACTIONS: Reset Demo Account
  // -------------------------------------------------------------
  async function handleResetAccount() {
    if (!confirm('Reset your QuantFlow paper account back to default $100,000 virtual balance?')) return;
    try {
      const res = await fetch('/api/demo/quantflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RESET_DEMO_ACCOUNT', payload: {} }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setState(data.quantflow);
        setOrderMessage({ text: 'Account reset successfully.', type: 'success' });
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Active Candle for Inspector
  const activeCandle = hoveredCandle || (candles.length > 0 ? candles[candles.length - 1] : null);
  const candleChange = activeCandle ? activeCandle.close - activeCandle.open : 0;
  const candleChangePct = activeCandle ? (candleChange / activeCandle.open) * 100 : 0;

  // Render SVG Candlestick Math
  const minPrice = useMemo(() => {
    if (candles.length === 0) return 0;
    const lows = candles.map((c) => c.low);
    return Math.min(...lows) * 0.998;
  }, [candles]);

  const maxPrice = useMemo(() => {
    if (candles.length === 0) return 100;
    const highs = candles.map((c) => c.high);
    return Math.max(...highs) * 100.2 / 100;
  }, [candles]);

  const priceRange = maxPrice - minPrice || 1;
  const chartHeight = 260;
  const volumeHeight = 60;
  const chartWidth = 720;
  const barWidth = Math.max(4, Math.floor(chartWidth / (candles.length || 1)) - 3);

  const maxVolume = useMemo(() => {
    return Math.max(...candles.map((c) => c.volume), 1000);
  }, [candles]);

  return (
    <div className="quantflow-terminal">
      {/* MANDATORY PROMINENT DISCLAIMER */}
      <div className="qf-disclaimer-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="qf-disclaimer-badge">SIMULATED ENVIRONMENT</span>
          <span>SIMULATED TRADING ENVIRONMENT — NO REAL MONEY OR LIVE BROKER ORDERS.</span>
        </div>
        <button
          onClick={handleResetAccount}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#f8fafc',
            padding: '4px 10px',
            borderRadius: '4px',
            fontSize: '0.72rem',
            cursor: 'pointer',
            fontWeight: 700,
          }}
        >
          <i className="fas fa-arrows-rotate" style={{ marginRight: '4px' }}></i> Reset Demo
        </button>
      </div>

      {/* TOP METRICS RIBBON */}
      <div className="qf-metrics-strip">
        <div className="qf-metric-card">
          <span className="qf-metric-label">Portfolio Equity</span>
          <span className="qf-metric-value qf-val-cyan">
            ${portfolioEquity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="qf-metric-card">
          <span className="qf-metric-label">Virtual Balance</span>
          <span className="qf-metric-value">
            ${state.virtualBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="qf-metric-card">
          <span className="qf-metric-label">Unrealized P&L</span>
          <span className={`qf-metric-value ${totalUnrealizedPnl >= 0 ? 'qf-val-green' : 'qf-val-red'}`}>
            {totalUnrealizedPnl >= 0 ? '+' : ''}${totalUnrealizedPnl.toFixed(2)}
          </span>
        </div>
        <div className="qf-metric-card">
          <span className="qf-metric-label">Realized P&L</span>
          <span className={`qf-metric-value ${totalRealizedPnl >= 0 ? 'qf-val-green' : 'qf-val-red'}`}>
            {totalRealizedPnl >= 0 ? '+' : ''}${totalRealizedPnl.toFixed(2)}
          </span>
        </div>
        <div className="qf-metric-card">
          <span className="qf-metric-label">Win Rate ({totalTradesCount} Trades)</span>
          <span className="qf-metric-value qf-val-green">{winRatePercent}%</span>
        </div>
        <div className="qf-metric-card">
          <span className="qf-metric-label">Risk Exposure</span>
          <span className={`qf-metric-value ${exposurePercent > 50 ? 'qf-val-amber' : 'qf-val-cyan'}`}>
            {exposurePercent}% (${totalExposureUsd.toLocaleString()})
          </span>
        </div>
      </div>

      {/* TERMINAL NAVIGATION TABS */}
      <div className="qf-tab-nav">
        <button
          className={`qf-tab-btn ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
        >
          <i className="fas fa-chart-candlestick"></i> Terminal & Chart
        </button>
        <button
          className={`qf-tab-btn ${activeTab === 'strategies' ? 'active' : ''}`}
          onClick={() => setActiveTab('strategies')}
        >
          <i className="fas fa-microchip"></i> Strategy Builder & Signals ({state.signals.length})
        </button>
        <button
          className={`qf-tab-btn ${activeTab === 'backtest' ? 'active' : ''}`}
          onClick={() => setActiveTab('backtest')}
        >
          <i className="fas fa-flask"></i> Historical Backtester
        </button>
        <button
          className={`qf-tab-btn ${activeTab === 'risk' ? 'active' : ''}`}
          onClick={() => setActiveTab('risk')}
        >
          <i className="fas fa-shield-halved"></i> Risk Guardrails
        </button>
        <button
          className={`qf-tab-btn ${activeTab === 'journal' ? 'active' : ''}`}
          onClick={() => setActiveTab('journal')}
        >
          <i className="fas fa-book-journal-whills"></i> Trade Journal ({state.tradeJournal.length})
        </button>
      </div>

      {/* WORKSPACE BODY */}
      <div className="qf-workspace-body">
        {/* ============================================================== */}
        {/* VIEW 1: TERMINAL & CHART */}
        {/* ============================================================== */}
        {activeTab === 'terminal' && (
          <div>
            <div className="qf-trading-layout">
              {/* LEFT: CANDLESTICK CHART */}
              <div className="qf-chart-card">
                <div className="qf-chart-header">
                  <div className="qf-symbol-selector-group">
                    <select
                      className="qf-select-pill"
                      value={selectedSymbol}
                      onChange={(e) => setSelectedSymbol(e.target.value as SymbolKey)}
                    >
                      <option value="BTC/USD">BTC/USD (Synthetic)</option>
                      <option value="ETH/USD">ETH/USD (Synthetic)</option>
                      <option value="NIFTY50">NIFTY50 (Synthetic)</option>
                      <option value="AAPL">AAPL (Synthetic)</option>
                    </select>

                    <div className="qf-timeframe-group">
                      {(['1m', '5m', '15m', '1h', '1D'] as TimeframeKey[]).map((tf) => (
                        <button
                          key={tf}
                          className={`qf-tf-btn ${selectedTimeframe === tf ? 'active' : ''}`}
                          onClick={() => setSelectedTimeframe(tf)}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Indicator Checkbox Toggles */}
                  <div className="qf-indicator-toggles">
                    <label className="qf-ind-checkbox">
                      <input
                        type="checkbox"
                        checked={showSma20}
                        onChange={(e) => setShowSma20(e.target.checked)}
                      />
                      <span style={{ color: '#38bdf8' }}>SMA 20</span>
                    </label>
                    <label className="qf-ind-checkbox">
                      <input
                        type="checkbox"
                        checked={showEma50}
                        onChange={(e) => setShowEma50(e.target.checked)}
                      />
                      <span style={{ color: '#f59e0b' }}>EMA 50</span>
                    </label>
                    <label className="qf-ind-checkbox">
                      <input
                        type="checkbox"
                        checked={showBollinger}
                        onChange={(e) => setShowBollinger(e.target.checked)}
                      />
                      <span style={{ color: '#818cf8' }}>Bollinger (20,2)</span>
                    </label>
                    <label className="qf-ind-checkbox">
                      <input
                        type="checkbox"
                        checked={showRsiSubchart}
                        onChange={(e) => setShowRsiSubchart(e.target.checked)}
                      />
                      <span>RSI (14)</span>
                    </label>
                    <label className="qf-ind-checkbox">
                      <input
                        type="checkbox"
                        checked={showMacdSubchart}
                        onChange={(e) => setShowMacdSubchart(e.target.checked)}
                      />
                      <span>MACD</span>
                    </label>
                  </div>
                </div>

                {/* OHLC INSPECTOR BAR */}
                {activeCandle && (
                  <div className="qf-ohlc-inspector-bar">
                    <span className="qf-ohlc-item">
                      Time: <b>{activeCandle.time}</b>
                    </span>
                    <span className="qf-ohlc-item">
                      O: <b>{activeCandle.open.toFixed(2)}</b>
                    </span>
                    <span className="qf-ohlc-item">
                      H: <b>{activeCandle.high.toFixed(2)}</b>
                    </span>
                    <span className="qf-ohlc-item">
                      L: <b>{activeCandle.low.toFixed(2)}</b>
                    </span>
                    <span className="qf-ohlc-item">
                      C: <b>{activeCandle.close.toFixed(2)}</b>
                    </span>
                    <span
                      className="qf-ohlc-item"
                      style={{ color: candleChange >= 0 ? '#10b981' : '#ef4444' }}
                    >
                      {candleChange >= 0 ? '+' : ''}
                      {candleChange.toFixed(2)} ({candleChangePct.toFixed(2)}%)
                    </span>
                    <span className="qf-ohlc-item">
                      Vol: <b>{activeCandle.volume.toLocaleString()}</b>
                    </span>
                  </div>
                )}

                {/* SVG CHART VIEWPORT */}
                <div className="qf-chart-viewport">
                  <svg
                    width="100%"
                    height="100%"
                    viewBox={`0 0 ${chartWidth} ${chartHeight + volumeHeight}`}
                    preserveAspectRatio="none"
                    style={{ overflow: 'visible' }}
                  >
                    {/* Gridlines */}
                    <line x1="0" y1="65" x2={chartWidth} y2="65" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />
                    <line x1="0" y1="130" x2={chartWidth} y2="130" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />
                    <line x1="0" y1="195" x2={chartWidth} y2="195" stroke="rgba(255,255,255,0.04)" strokeDasharray="4 4" />
                    <line x1="0" y1={chartHeight} x2={chartWidth} y2={chartHeight} stroke="rgba(255,255,255,0.08)" />

                    {/* Volume Bars */}
                    {candles.map((c, idx) => {
                      const x = idx * (chartWidth / candles.length) + 2;
                      const vHeight = (c.volume / maxVolume) * volumeHeight;
                      const y = chartHeight + volumeHeight - vHeight;
                      const isUp = c.close >= c.open;
                      return (
                        <rect
                          key={`vol-${idx}`}
                          x={x}
                          y={y}
                          width={barWidth}
                          height={vHeight}
                          fill={isUp ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}
                        />
                      );
                    })}

                    {/* Bollinger Bands Fill & Lines */}
                    {bollinger && (
                      <>
                        {/* Upper Band */}
                        <path
                          d={candles
                            .map((c, i) => {
                              const val = bollinger.upper[i];
                              if (val === null) return '';
                              const x = i * (chartWidth / candles.length) + barWidth / 2;
                              const y = chartHeight - ((val - minPrice) / priceRange) * chartHeight;
                              return `${i === 0 || !bollinger.upper[i - 1] ? 'M' : 'L'} ${x} ${y}`;
                            })
                            .filter(Boolean)
                            .join(' ')}
                          fill="none"
                          stroke="#818cf8"
                          strokeWidth="1"
                          strokeDasharray="2 2"
                        />
                        {/* Lower Band */}
                        <path
                          d={candles
                            .map((c, i) => {
                              const val = bollinger.lower[i];
                              if (val === null) return '';
                              const x = i * (chartWidth / candles.length) + barWidth / 2;
                              const y = chartHeight - ((val - minPrice) / priceRange) * chartHeight;
                              return `${i === 0 || !bollinger.lower[i - 1] ? 'M' : 'L'} ${x} ${y}`;
                            })
                            .filter(Boolean)
                            .join(' ')}
                          fill="none"
                          stroke="#818cf8"
                          strokeWidth="1"
                          strokeDasharray="2 2"
                        />
                      </>
                    )}

                    {/* SMA 20 Overlay */}
                    {showSma20 && (
                      <path
                        d={candles
                          .map((c, i) => {
                            const val = sma20[i];
                            if (val === null) return '';
                            const x = i * (chartWidth / candles.length) + barWidth / 2;
                            const y = chartHeight - ((val - minPrice) / priceRange) * chartHeight;
                            return `${i === 0 || sma20[i - 1] === null ? 'M' : 'L'} ${x} ${y}`;
                          })
                          .filter(Boolean)
                          .join(' ')}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.5"
                      />
                    )}

                    {/* EMA 50 Overlay */}
                    {showEma50 && (
                      <path
                        d={candles
                          .map((c, i) => {
                            const val = ema50[i];
                            if (val === null) return '';
                            const x = i * (chartWidth / candles.length) + barWidth / 2;
                            const y = chartHeight - ((val - minPrice) / priceRange) * chartHeight;
                            return `${i === 0 || ema50[i - 1] === null ? 'M' : 'L'} ${x} ${y}`;
                          })
                          .filter(Boolean)
                          .join(' ')}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                      />
                    )}

                    {/* Candlesticks (Wick + Body) */}
                    {candles.map((c, idx) => {
                      const x = idx * (chartWidth / candles.length);
                      const midX = x + barWidth / 2;
                      const isUp = c.close >= c.open;
                      const wickColor = isUp ? '#10b981' : '#ef4444';

                      const yHigh = chartHeight - ((c.high - minPrice) / priceRange) * chartHeight;
                      const yLow = chartHeight - ((c.low - minPrice) / priceRange) * chartHeight;
                      const yOpen = chartHeight - ((c.open - minPrice) / priceRange) * chartHeight;
                      const yClose = chartHeight - ((c.close - minPrice) / priceRange) * chartHeight;

                      const bodyTop = Math.min(yOpen, yClose);
                      const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));

                      return (
                        <g
                          key={`candle-${idx}`}
                          onMouseEnter={() => setHoveredCandle(c)}
                          style={{ cursor: 'crosshair' }}
                        >
                          {/* Upper & Lower Wick */}
                          <line x1={midX} y1={yHigh} x2={midX} y2={yLow} stroke={wickColor} strokeWidth="1" />
                          {/* Candle Real Body */}
                          <rect
                            x={x}
                            y={bodyTop}
                            width={barWidth}
                            height={bodyHeight}
                            fill={wickColor}
                            rx="1"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* SUB-CHART: RSI (14) */}
                {showRsiSubchart && (
                  <div
                    style={{
                      height: '70px',
                      background: '#070b12',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      position: 'relative',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#94a3b8' }}>
                      <span>RSI(14): <b style={{ color: '#38bdf8' }}>{rsi14[rsi14.length - 1] ?? '--'}</b></span>
                      <span>Overbought: 70 / Oversold: 30</span>
                    </div>
                    <svg width="100%" height="45" viewBox={`0 0 ${chartWidth} 100`} preserveAspectRatio="none">
                      <line x1="0" y1="30" x2={chartWidth} y2="30" stroke="rgba(239, 68, 68, 0.4)" strokeDasharray="3 3" />
                      <line x1="0" y1="70" x2={chartWidth} y2="70" stroke="rgba(16, 185, 129, 0.4)" strokeDasharray="3 3" />
                      <path
                        d={candles
                          .map((c, i) => {
                            const val = rsi14[i];
                            if (val === null) return '';
                            const x = i * (chartWidth / candles.length) + barWidth / 2;
                            const y = 100 - val; // 0 to 100
                            return `${i === 0 || rsi14[i - 1] === null ? 'M' : 'L'} ${x} ${y}`;
                          })
                          .filter(Boolean)
                          .join(' ')}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* RIGHT: ORDER EXECUTION PANEL */}
              <div className="qf-order-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Simulated Execution</h3>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Zero-Risk Paper Fill</span>
                </div>

                {/* Long / Short Toggle */}
                <div className="qf-side-toggle">
                  <button
                    className={`qf-side-btn long ${orderSide === 'LONG' ? 'active' : ''}`}
                    onClick={() => setOrderSide('LONG')}
                  >
                    <i className="fas fa-arrow-trend-up"></i> BUY / LONG
                  </button>
                  <button
                    className={`qf-side-btn short ${orderSide === 'SHORT' ? 'active' : ''}`}
                    onClick={() => setOrderSide('SHORT')}
                  >
                    <i className="fas fa-arrow-trend-down"></i> SELL / SHORT
                  </button>
                </div>

                {/* Notional Capital Input */}
                <div className="qf-field-group">
                  <label className="qf-field-label">
                    <span>Order Size (Virtual USD)</span>
                    <span style={{ color: '#38bdf8' }}>Avail: ${state.virtualBalance.toLocaleString()}</span>
                  </label>
                  <div className="qf-input-wrapper">
                    <input
                      type="number"
                      value={orderNotionalUsd}
                      onChange={(e) => setOrderNotionalUsd(Number(e.target.value))}
                      step={1000}
                      min={500}
                      max={50000}
                    />
                    <span className="qf-input-addon">USD</span>
                  </div>
                </div>

                {/* Quick % Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {[10, 25, 50, 75].map((pct) => (
                    <button
                      key={pct}
                      style={{
                        background: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: '#94a3b8',
                        padding: '4px',
                        borderRadius: '4px',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                      onClick={() => setOrderNotionalUsd(Math.floor((state.virtualBalance * pct) / 100))}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>

                {/* Risk Parameters: Stop Loss & Take Profit */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="qf-field-group">
                    <label className="qf-field-label">Stop Loss (%)</label>
                    <div className="qf-input-wrapper">
                      <input
                        type="number"
                        value={orderSlPercent}
                        onChange={(e) => setOrderSlPercent(Number(e.target.value))}
                        step={0.5}
                        min={0.5}
                      />
                      <span className="qf-input-addon">%</span>
                    </div>
                  </div>
                  <div className="qf-field-group">
                    <label className="qf-field-label">Take Profit (%)</label>
                    <div className="qf-input-wrapper">
                      <input
                        type="number"
                        value={orderTpPercent}
                        onChange={(e) => setOrderTpPercent(Number(e.target.value))}
                        step={0.5}
                        min={1.0}
                      />
                      <span className="qf-input-addon">%</span>
                    </div>
                  </div>
                </div>

                {/* Calculated Slip & Fee Summary */}
                <div
                  style={{
                    background: '#111827',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    color: '#94a3b8',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Reference Price:</span>
                    <b style={{ color: '#f8fafc' }}>${currentPrice.toLocaleString()}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Simulated Slippage (0.04%):</span>
                    <span>${((orderNotionalUsd * 0.0004)).toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Fixed Commission:</span>
                    <span>$1.50</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Estimated Fill Qty:</span>
                    <b style={{ color: '#38bdf8' }}>{(orderNotionalUsd / currentPrice).toFixed(4)}</b>
                  </div>
                </div>

                {/* Risk Guardrail Warning if limit exceeded */}
                {orderNotionalUsd > dynamicMaxPositionSize && (
                  <div className="qf-risk-alert-box">
                    <i className="fas fa-triangle-exclamation" style={{ marginTop: '2px' }}></i>
                    <div>
                      <b>Risk Guardrail Warning:</b> Requested size (${orderNotionalUsd.toLocaleString()}) exceeds the Dynamic Position Limit of ${dynamicMaxPositionSize.toLocaleString()} (min($25,000, 25% of current equity)).
                    </div>
                  </div>
                )}

                {/* Circuit Breaker Warning if tripped */}
                {state.riskSettings.circuitBreakerTripped && (
                  <div className="qf-risk-alert-box" style={{ background: 'rgba(239, 68, 68, 0.15)', borderColor: '#ef4444', color: '#fca5a5' }}>
                    <i className="fas fa-ban" style={{ marginTop: '2px' }}></i>
                    <div>
                      <b>Daily Loss Circuit Breaker Active:</b> Cumulative daily loss of ${(state.riskSettings.cumulativeRealizedDailyLossUsd || 0).toLocaleString()} reached limit (${state.riskSettings.maxDailyLossUsd.toLocaleString()}). New orders are blocked until next 00:00 UTC daily reset.
                    </div>
                  </div>
                )}

                {orderMessage && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      background: orderMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      color: orderMessage.type === 'success' ? '#34d399' : '#fca5a5',
                      border: `1px solid ${orderMessage.type === 'success' ? '#10b981' : '#ef4444'}`,
                    }}
                  >
                    {orderMessage.text}
                  </div>
                )}

                {/* Execute Button */}
                <button
                  className={`qf-order-btn ${orderSide === 'LONG' ? 'buy' : 'sell'}`}
                  disabled={
                    isSubmittingOrder ||
                    state.riskSettings.circuitBreakerTripped ||
                    state.riskSettings.killSwitchActive ||
                    orderNotionalUsd > state.virtualBalance ||
                    orderNotionalUsd > dynamicMaxPositionSize ||
                    orderNotionalUsd <= 0
                  }
                  onClick={handleExecuteOrder}
                >
                  {isSubmittingOrder ? (
                    <span>Executing Paper Order...</span>
                  ) : state.riskSettings.circuitBreakerTripped ? (
                    <span>Circuit Breaker Active (Orders Blocked)</span>
                  ) : state.riskSettings.killSwitchActive ? (
                    <span>Kill Switch Active (Orders Blocked)</span>
                  ) : (
                    <>
                      <i className="fas fa-bolt"></i>
                      <span>
                        Simulate {orderSide} {selectedSymbol} (${orderNotionalUsd.toLocaleString()})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* OPEN POSITIONS TABLE */}
            <div className="qf-table-container">
              <div className="qf-table-header">
                <span className="qf-table-title">
                  <i className="fas fa-layer-group" style={{ color: '#38bdf8' }}></i>
                  Open Paper Positions ({state.positions.length})
                </span>
                <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  Live simulated P&L updated per market tick
                </span>
              </div>

              {state.positions.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                  No open positions. Use the order panel above to execute a simulated trade.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="qf-data-table">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Side</th>
                        <th>Size</th>
                        <th>Entry Price</th>
                        <th>Market Price</th>
                        <th>Stop Loss</th>
                        <th>Take Profit</th>
                        <th>Unrealized P&L</th>
                        <th>Strategy</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.positions.map((pos) => {
                        const mktPrice = pos.symbol === selectedSymbol ? currentPrice : pos.currentPrice;
                        const diff = pos.side === 'LONG' ? mktPrice - pos.entryPrice : pos.entryPrice - mktPrice;
                        const uPnl = Math.round(diff * pos.quantity * 100) / 100;
                        const uPnlPct = Math.round((uPnl / pos.notionalValueUsd) * 10000) / 100;

                        return (
                          <tr key={pos.id}>
                            <td style={{ fontWeight: 800, color: '#f8fafc' }}>{pos.symbol}</td>
                            <td>
                              <span className={`qf-badge ${pos.side === 'LONG' ? 'qf-badge-long' : 'qf-badge-short'}`}>
                                {pos.side}
                              </span>
                            </td>
                            <td>{pos.quantity}</td>
                            <td>${pos.entryPrice.toLocaleString()}</td>
                            <td>${mktPrice.toLocaleString()}</td>
                            <td style={{ color: '#fca5a5' }}>${pos.stopLossPrice.toLocaleString()}</td>
                            <td style={{ color: '#86efac' }}>${pos.takeProfitPrice.toLocaleString()}</td>
                            <td style={{ fontWeight: 800 }} className={uPnl >= 0 ? 'qf-val-green' : 'qf-val-red'}>
                              {uPnl >= 0 ? '+' : ''}${uPnl.toFixed(2)} ({uPnlPct}%)
                            </td>
                            <td style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{pos.strategyName}</td>
                            <td>
                              <button
                                className="qf-btn-close-pos"
                                onClick={() => handleClosePosition(pos.id)}
                              >
                                Close
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 2: STRATEGY BUILDER & SIGNALS */}
        {/* ============================================================== */}
        {activeTab === 'strategies' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Quantitative Strategy Library</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Select and tune automated algorithm parameters with deterministic rule-based signal generation.
                </p>
              </div>

              <button
                style={{
                  background: '#0284c7',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                disabled={isGeneratingSignal}
                onClick={handleGenerateSignal}
              >
                <i className="fas fa-radar"></i>
                <span>{isGeneratingSignal ? 'Scanning Market...' : 'Generate Live Signal'}</span>
              </button>
            </div>

            {/* STRATEGY CARDS GRID */}
            <div className="qf-strategy-grid">
              {Object.values(state.strategies).map((strat) => {
                const isSelected = strat.id === selectedStrategyId;
                return (
                  <div
                    key={strat.id}
                    className={`qf-strategy-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedStrategyId(strat.id)}
                  >
                    <div className="qf-strat-header">
                      <div>
                        <div className="qf-strat-title">{strat.name}</div>
                        <div className="qf-strat-desc">{strat.description}</div>
                      </div>
                      {isSelected && (
                        <span style={{ fontSize: '0.72rem', background: '#38bdf8', color: '#090d16', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                          ACTIVE
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '10px' }}>
                      <div className="qf-param-row">
                        <span>Fast MA Period</span>
                        <b>{strat.fastMaPeriod} bars</b>
                      </div>
                      <div className="qf-param-row">
                        <span>Slow MA Period</span>
                        <b>{strat.slowMaPeriod} bars</b>
                      </div>
                      <div className="qf-param-row">
                        <span>RSI Thresholds</span>
                        <b>{strat.rsiOversold} / {strat.rsiOverbought}</b>
                      </div>
                      <div className="qf-param-row">
                        <span>Risk Target (SL / TP)</span>
                        <b>{strat.stopLossPercent}% / {strat.takeProfitPercent}%</b>
                      </div>
                      <div className="qf-param-row">
                        <span>Default Position Size</span>
                        <b>${strat.defaultPositionSizeUsd.toLocaleString()}</b>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* RECENT SIGNALS LOG */}
            <div className="qf-table-container" style={{ marginTop: '24px' }}>
              <div className="qf-table-header">
                <span className="qf-table-title">
                  <i className="fas fa-bell" style={{ color: '#f59e0b' }}></i>
                  Deterministic Signal Feed ({state.signals.length})
                </span>
                <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  No black-box predictions; transparent mathematical indicator triggers
                </span>
              </div>

              <div className="qf-signal-list" style={{ padding: '16px' }}>
                {state.signals.map((sig) => (
                  <div
                    key={sig.id}
                    className={`qf-signal-item ${sig.type.toLowerCase()}`}
                  >
                    <div className="qf-sig-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          className={`qf-badge ${
                            sig.type === 'BUY'
                              ? 'qf-badge-long'
                              : sig.type === 'SELL'
                              ? 'qf-badge-short'
                              : ''
                          }`}
                          style={{ fontSize: '0.8rem', padding: '3px 8px' }}
                        >
                          {sig.type} SIGNAL
                        </span>
                        <span>{sig.symbol} @ ${sig.price.toLocaleString()}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Confidence: <b style={{ color: '#38bdf8' }}>{sig.confidenceScore}%</b>
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                      Trigger: <b>{sig.triggerIndicator}</b> • Strategy: {sig.strategyName}
                    </div>

                    <div className="qf-sig-reason">{sig.reasoning}</div>

                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>
                      <span>Stop Loss: <b style={{ color: '#fca5a5' }}>${sig.stopLossPrice.toLocaleString()}</b></span>
                      <span>Take Profit: <b style={{ color: '#86efac' }}>${sig.takeProfitPrice.toLocaleString()}</b></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 3: HISTORICAL BACKTESTER */}
        {/* ============================================================== */}
        {activeTab === 'backtest' && (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Strategy Historical Simulation</h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                Stress test strategies across deterministic synthetic market sequences with slippage and commission models.
              </p>
            </div>

            {/* Backtester Setup Card */}
            <div
              style={{
                background: '#0c111d',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '8px',
                padding: '18px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px',
                alignItems: 'end',
              }}
            >
              <div className="qf-field-group">
                <label className="qf-field-label">Strategy Model</label>
                <select
                  className="qf-select-pill"
                  value={btStrategyId}
                  onChange={(e) => setBtStrategyId(e.target.value)}
                  style={{ width: '100%', padding: '8px' }}
                >
                  <option value="ma-crossover">Moving Average Crossover</option>
                  <option value="rsi-reversal">RSI Mean-Reversion</option>
                  <option value="macd-momentum">MACD Momentum</option>
                  <option value="bollinger-breakout">Bollinger Breakout</option>
                </select>
              </div>

              <div className="qf-field-group">
                <label className="qf-field-label">Synthetic Asset</label>
                <select
                  className="qf-select-pill"
                  value={btSymbol}
                  onChange={(e) => setBtSymbol(e.target.value as SymbolKey)}
                  style={{ width: '100%', padding: '8px' }}
                >
                  <option value="BTC/USD">BTC/USD (Synthetic)</option>
                  <option value="ETH/USD">ETH/USD (Synthetic)</option>
                  <option value="NIFTY50">NIFTY50 (Synthetic)</option>
                  <option value="AAPL">AAPL (Synthetic)</option>
                </select>
              </div>

              <div className="qf-field-group">
                <label className="qf-field-label">Timeframe Interval</label>
                <select
                  className="qf-select-pill"
                  value={btTimeframe}
                  onChange={(e) => setBtTimeframe(e.target.value as TimeframeKey)}
                  style={{ width: '100%', padding: '8px' }}
                >
                  <option value="15m">15 Minutes</option>
                  <option value="1h">1 Hour</option>
                  <option value="1D">1 Day</option>
                </select>
              </div>

              <div className="qf-field-group">
                <label className="qf-field-label">Virtual Capital ($)</label>
                <input
                  type="number"
                  value={btCapital}
                  onChange={(e) => setBtCapital(Number(e.target.value))}
                  style={{
                    background: '#131b2e',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#f8fafc',
                    padding: '8px',
                    borderRadius: '6px',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <div>
                <button
                  style={{
                    width: '100%',
                    background: '#10b981',
                    border: 'none',
                    color: '#ffffff',
                    padding: '10px',
                    borderRadius: '6px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                  disabled={isRunningBacktest}
                  onClick={handleRunBacktest}
                >
                  <i className="fas fa-play"></i>
                  <span>{isRunningBacktest ? 'Simulating...' : 'Run Backtest'}</span>
                </button>
              </div>
            </div>

            {/* Backtest Results */}
            {state.recentBacktest && (
              <div className="qf-backtest-results">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
                      Backtest Outcome: {state.recentBacktest.strategyName} on {state.recentBacktest.symbol}
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      Processed {state.recentBacktest.candleCount} bars ({state.recentBacktest.timeframe}) • Zero look-ahead bias
                    </span>
                  </div>
                  <span
                    className={`qf-badge ${state.recentBacktest.totalReturnPercent >= 0 ? 'qf-badge-long' : 'qf-badge-short'}`}
                    style={{ fontSize: '0.9rem', padding: '4px 10px' }}
                  >
                    Return: {state.recentBacktest.totalReturnPercent >= 0 ? '+' : ''}{state.recentBacktest.totalReturnPercent}%
                  </span>
                </div>

                <div className="qf-kpi-grid">
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Initial Capital</span>
                    <span className="qf-kpi-stat">${state.recentBacktest.initialCapitalUsd.toLocaleString()}</span>
                  </div>
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Final Equity</span>
                    <span className="qf-kpi-stat qf-val-cyan">${state.recentBacktest.finalEquityUsd.toLocaleString()}</span>
                  </div>
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Max Drawdown</span>
                    <span className="qf-kpi-stat qf-val-red">-{state.recentBacktest.maxDrawdownPercent}%</span>
                  </div>
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Win Rate</span>
                    <span className="qf-kpi-stat qf-val-green">{state.recentBacktest.winRatePercent}%</span>
                  </div>
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Profit Factor</span>
                    <span className="qf-kpi-stat">{state.recentBacktest.profitFactor}</span>
                  </div>
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Total Trades</span>
                    <span className="qf-kpi-stat">{state.recentBacktest.totalTrades}</span>
                  </div>
                  <div className="qf-kpi-box">
                    <span className="qf-kpi-title">Sharpe Ratio</span>
                    <span className="qf-kpi-stat qf-val-amber">{state.recentBacktest.sharpeRatioEstimate}</span>
                  </div>
                </div>

                {/* Assumptions List */}
                <div style={{ background: '#090d16', padding: '12px', borderRadius: '6px', fontSize: '0.78rem', color: '#94a3b8' }}>
                  <b style={{ color: '#cbd5e1' }}>Engine Assumptions & Disclaimers:</b>
                  <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
                    {state.recentBacktest.assumptions.map((item, idx) => (
                      <li key={idx} style={{ marginBottom: '2px' }}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 4: RISK GUARDRAILS */}
        {/* ============================================================== */}
        {activeTab === 'risk' && (
          <div>
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Pre-Trade Risk Management & Circuit Breakers</h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                Algorithmic kill-switches and exposure limiters to protect capital against tail risk.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <div style={{ background: '#0c111d', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '18px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 800 }}>Account Risk Thresholds</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Dynamic Position Limit:</span>
                    <b style={{ color: '#f8fafc' }}>${dynamicMaxPositionSize.toLocaleString()} (min($25k, 25% eq))</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Max Daily Loss Limit:</span>
                    <b style={{ color: '#ef4444' }}>${state.riskSettings.maxDailyLossUsd.toLocaleString()}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Today's Realized Loss:</span>
                    <b style={{ color: (state.riskSettings.cumulativeRealizedDailyLossUsd || 0) > 0 ? '#ef4444' : '#10b981' }}>
                      ${(state.riskSettings.cumulativeRealizedDailyLossUsd || 0).toLocaleString()} / ${state.riskSettings.maxDailyLossUsd.toLocaleString()}
                    </b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Circuit Breaker Status:</span>
                    <b style={{ color: state.riskSettings.circuitBreakerTripped ? '#ef4444' : '#10b981' }}>
                      {state.riskSettings.circuitBreakerTripped ? 'TRIPPED (HALTED)' : 'NORMAL (ACTIVE)'}
                    </b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Daily Reset Boundary:</span>
                    <b style={{ color: '#94a3b8' }}>00:00:00 UTC Daily</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Risk Per Trade Limit:</span>
                    <b style={{ color: '#f59e0b' }}>{state.riskSettings.riskPerTradeLimitPercent}%</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Current Portfolio Exposure:</span>
                    <b style={{ color: '#38bdf8' }}>${totalExposureUsd.toLocaleString()} ({exposurePercent}%)</b>
                  </div>
                </div>
              </div>

              <div style={{ background: '#0c111d', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '18px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 800 }}>Emergency Kill-Switch</h4>
                <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.4, margin: '0 0 14px 0' }}>
                  Immediately halts all simulated webhook order routing and blocks any incoming signal execution.
                </p>
                <button
                  style={{
                    background: state.riskSettings.killSwitchActive ? '#10b981' : '#ef4444',
                    border: 'none',
                    color: '#ffffff',
                    padding: '10px 16px',
                    borderRadius: '6px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    setState((prev) => ({
                      ...prev,
                      riskSettings: {
                        ...prev.riskSettings,
                        killSwitchActive: !prev.riskSettings.killSwitchActive,
                      },
                    }));
                  }}
                >
                  <i className="fas fa-power-off" style={{ marginRight: '6px' }}></i>
                  {state.riskSettings.killSwitchActive ? 'Deactivate Kill-Switch' : 'Trigger Emergency Kill-Switch'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 5: TRADE JOURNAL */}
        {/* ============================================================== */}
        {activeTab === 'journal' && (
          <div>
            <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Simulated Trade Journal</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Audited trade log with entry/exit prices, fees, slippage and editable visitor notes.
                </p>
              </div>
            </div>

            <div className="qf-table-container">
              <table className="qf-data-table">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Side</th>
                    <th>Size</th>
                    <th>Entry</th>
                    <th>Exit</th>
                    <th>Realized P&L</th>
                    <th>Exit Reason</th>
                    <th>Fees/Slip</th>
                    <th>Journal Notes (Click to Edit)</th>
                  </tr>
                </thead>
                <tbody>
                  {state.tradeJournal.map((trade) => (
                    <tr key={trade.id}>
                      <td style={{ fontWeight: 800, color: '#f8fafc' }}>{trade.symbol}</td>
                      <td>
                        <span className={`qf-badge ${trade.side === 'LONG' ? 'qf-badge-long' : 'qf-badge-short'}`}>
                          {trade.side}
                        </span>
                      </td>
                      <td>{trade.quantity}</td>
                      <td>${trade.entryPrice.toLocaleString()}</td>
                      <td>${trade.exitPrice.toLocaleString()}</td>
                      <td style={{ fontWeight: 800 }} className={trade.realizedPnl >= 0 ? 'qf-val-green' : 'qf-val-red'}>
                        {trade.realizedPnl >= 0 ? '+' : ''}${trade.realizedPnl.toFixed(2)} ({trade.realizedPnlPercent}%)
                      </td>
                      <td>
                        <span style={{ fontSize: '0.72rem', background: '#1e293b', padding: '2px 6px', borderRadius: '4px' }}>
                          {trade.exitReason}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        ${trade.feesUsd.toFixed(2)} / ${trade.slippageUsd.toFixed(2)}
                      </td>
                      <td style={{ minWidth: '220px' }}>
                        {editingNoteId === trade.id ? (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                              className="qf-journal-notes-input"
                              value={tempNoteText}
                              onChange={(e) => setTempNoteText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveNote(trade.id);
                              }}
                              autoFocus
                            />
                            <button
                              style={{
                                background: '#10b981',
                                border: 'none',
                                color: '#ffffff',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                fontSize: '0.72rem',
                              }}
                              onClick={() => handleSaveNote(trade.id)}
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <div
                            style={{ cursor: 'pointer', color: trade.notes ? '#cbd5e1' : '#64748b', fontStyle: trade.notes ? 'normal' : 'italic' }}
                            onClick={() => {
                              setEditingNoteId(trade.id);
                              setTempNoteText(trade.notes || '');
                            }}
                          >
                            {trade.notes || '+ Add analysis notes...'}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MANDATORY PERSISTENT DISCLOSURE (CANNOT BE HIDDEN BEHIND MODAL) */}
      <div className="qf-persistent-footer-disclosure">
        <b>REGULATORY & RISK DISCLOSURE:</b> This is a simulated educational trading environment. All market data, signals, trades, backtests and performance figures are illustrative. No real orders are executed. This is not investment advice. Past simulated performance does not guarantee future results.
      </div>
    </div>
  );
}
