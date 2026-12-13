'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const AlgoTradingComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;
  const rad = p * Math.PI * 2;

  const bg = isLight ? '#f1f5f9' : '#0b0e14';
  const panelBg = isLight ? '#ffffff' : '#131722';
  const border = isLight ? '#e2e8f0' : '#242a38';
  const gridColor = isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.045)';
  const textPrimary = isLight ? '#0f172a' : '#d1d4dc';
  const textMuted = isLight ? '#64748b' : '#787b86';
  const bull = '#089981'; // Authentic TradingView Teal/Green
  const bear = '#f23645'; // Authentic TradingView Crimson
  const ema9Color = '#2962ff';
  const ema21Color = '#ff9800';

  // Generate 22 contiguous realistic OHLC candles
  const count = 22;
  const rawCloses: number[] = [];
  for (let i = 0; i < count; i++) {
    const wave =
      Math.sin((i / count) * Math.PI * 2 + rad) * 14 +
      Math.cos((i / count) * Math.PI * 4 - rad) * 7 +
      (i - count / 2) * 0.9;
    rawCloses.push(78 - wave);
  }

  const candles = rawCloses.map((closeY, i) => {
    const openY = i === 0 ? closeY + 5 : rawCloses[i - 1];
    const isBull = closeY <= openY; // smaller Y is higher price
    const bodyTop = Math.min(openY, closeY);
    const bodyH = Math.max(3.5, Math.abs(closeY - openY));
    const wickTop = bodyTop - (3 + Math.abs(Math.sin(i * 2.3 + rad)) * 7);
    const wickBot = bodyTop + bodyH + (3 + Math.abs(Math.cos(i * 1.9 + rad)) * 7);
    const volH = 5 + Math.abs(Math.sin(i * 1.7 + rad * 2)) * 18 + (bodyH > 8 ? 6 : 0);
    return { x: 10 + i * 12.6, openY, closeY, bodyTop, bodyH, wickTop, wickBot, isBull, volH };
  });

  // Smooth EMA9 & EMA21 lines
  const ema9Path = candles
    .map((c, i) => {
      const avg = (c.openY + c.closeY) * 0.5;
      return `${i === 0 ? 'M' : 'L'} ${(c.x + 3.5).toFixed(1)} ${avg.toFixed(1)}`;
    })
    .join(' ');

  const ema21Path = candles
    .map((c, i) => {
      const smooth = (c.openY + c.closeY) * 0.5 + 7 * Math.cos(i * 0.35 + rad);
      return `${i === 0 ? 'M' : 'L'} ${(c.x + 3.5).toFixed(1)} ${smooth.toFixed(1)}`;
    })
    .join(' ');

  const last = candles[candles.length - 1];
  const currentY = Math.max(18, Math.min(115, last.closeY));
  const yToPrice = (y: number) => (24920 - ((y - 10) / 115) * 120).toFixed(2);
  const livePrice = yToPrice(currentY);
  const openPx = yToPrice(last.openY);
  const highPx = yToPrice(last.wickTop);
  const lowPx = yToPrice(last.wickBot);

  // Smooth moving crosshair
  const scanT = 0.5 - 0.5 * Math.cos(rad);
  const scanIdx = Math.min(count - 1, Math.max(0, Math.floor(scanT * (count - 1))));
  const scanCandle = candles[scanIdx];

  // Orderbook depth
  const asks = [
    { px: (Number(livePrice) + 6.5).toFixed(2), sz: Math.round(140 + Math.sin(rad * 4) * 40), pct: 46 },
    { px: (Number(livePrice) + 4.0).toFixed(2), sz: Math.round(280 + Math.cos(rad * 3) * 60), pct: 68 },
    { px: (Number(livePrice) + 1.5).toFixed(2), sz: Math.round(410 + Math.sin(rad * 2) * 80), pct: 88 },
  ];
  const bids = [
    { px: (Number(livePrice) - 1.5).toFixed(2), sz: Math.round(460 + Math.cos(rad * 2) * 70), pct: 92 },
    { px: (Number(livePrice) - 4.0).toFixed(2), sz: Math.round(310 + Math.sin(rad * 3) * 50), pct: 72 },
    { px: (Number(livePrice) - 6.5).toFixed(2), sz: Math.round(190 + Math.cos(rad * 4) * 45), pct: 52 },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        padding: '12px',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: textPrimary,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        boxSizing: 'border-box',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {/* TradingView Top Instrument & OHLC Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '7px 12px',
          background: panelBg,
          border: `1px solid ${border}`,
          borderRadius: '8px',
          fontSize: '10.5px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontWeight: 800, letterSpacing: '0.02em' }}>NIFTY50-FUT</span>
          <span style={{ color: textMuted, fontSize: '9.5px', background: isLight ? '#f1f5f9' : '#1e222d', padding: '2px 5px', borderRadius: '4px' }}>
            1m • NSE
          </span>
          <span style={{ fontFamily: 'monospace', color: bull, fontWeight: 700, fontSize: '10px' }}>
            O {openPx} H {highPx} L {lowPx} C {livePrice}
          </span>
        </div>
        <span style={{ color: bull, fontSize: '9.5px', fontWeight: 700, fontFamily: 'monospace' }}>
          ● LIVE 1.1ms
        </span>
      </div>

      {/* Main Split: TradingView Candlestick Chart | L2 DOM Orderbook */}
      <div style={{ display: 'grid', gridTemplateColumns: '2.15fr 1fr', gap: '8px', flex: 1, minHeight: 0 }}>
        {/* Candlestick + Volume + EMA Chart */}
        <div
          style={{
            background: panelBg,
            border: `1px solid ${border}`,
            borderRadius: '8px',
            padding: '8px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          {/* Indicator Legend */}
          <div style={{ display: 'flex', gap: '10px', fontSize: '9px', fontFamily: 'monospace', marginBottom: '2px' }}>
            <span style={{ color: ema9Color, fontWeight: 700 }}>EMA(9) {yToPrice(currentY - 2)}</span>
            <span style={{ color: ema21Color, fontWeight: 700 }}>EMA(21) {yToPrice(currentY + 4)}</span>
            <span style={{ color: textMuted }}>VOL 14.2K</span>
          </div>

          <svg width="100%" height="210" viewBox="0 0 340 165" style={{ display: 'block' }}>
            {/* Price Gridlines + Right Y-Axis Labels */}
            {[20, 48, 76, 104, 132].map((y) => (
              <g key={y}>
                <line x1="0" y1={y} x2="292" y2={y} stroke={gridColor} strokeWidth="1" />
                <text x="296" y={y + 3} fill={textMuted} fontSize="8" fontFamily="monospace">
                  {yToPrice(y)}
                </text>
              </g>
            ))}

            {/* Vertical Time Gridlines */}
            {[50, 115, 180, 245].map((x, idx) => (
              <g key={x}>
                <line x1={x} y1="6" x2={x} y2="148" stroke={gridColor} strokeWidth="1" />
                <text x={x - 11} y="160" fill={textMuted} fontSize="8" fontFamily="monospace">
                  {['14:15', '14:30', '14:45', '15:00'][idx]}
                </text>
              </g>
            ))}

            {/* Volume Histogram along bottom (y=124..148) */}
            {candles.map((c, idx) => (
              <rect
                key={`v-${idx}`}
                x={c.x}
                y={148 - c.volH}
                width="7.2"
                height={c.volH}
                fill={c.isBull ? bull : bear}
                opacity="0.35"
              />
            ))}

            {/* EMA 21 & EMA 9 Overlays */}
            <path d={ema21Path} fill="none" stroke={ema21Color} strokeWidth="1.3" opacity="0.85" />
            <path d={ema9Path} fill="none" stroke={ema9Color} strokeWidth="1.5" />

            {/* Candlesticks (Wick + Body) */}
            {candles.map((c, idx) => {
              const color = c.isBull ? bull : bear;
              return (
                <g key={idx}>
                  <line x1={c.x + 3.6} y1={c.wickTop} x2={c.x + 3.6} y2={c.wickBot} stroke={color} strokeWidth="1.2" />
                  <rect x={c.x} y={c.bodyTop} width="7.2" height={c.bodyH} rx="0.8" fill={color} />
                </g>
              );
            })}

            {/* Buy Signal Marker on candle 8 */}
            <polygon
              points={`${candles[8].x + 3.6},${candles[8].wickBot + 3} ${candles[8].x},${candles[8].wickBot + 9} ${candles[8].x + 7.2},${candles[8].wickBot + 9}`}
              fill={ema9Color}
            />

            {/* Moving Crosshair */}
            <line
              x1={scanCandle.x + 3.6}
              y1="6"
              x2={scanCandle.x + 3.6}
              y2="148"
              stroke={textMuted}
              strokeDasharray="2 2"
              strokeWidth="0.9"
              opacity="0.6"
            />

            {/* Live Horizontal Price Line & Right-Axis Highlight Pill */}
            <line x1="0" y1={currentY} x2="292" y2={currentY} stroke={bull} strokeDasharray="3 3" strokeWidth="1" />
            <rect x="292" y={currentY - 7} width="47" height="14" rx="2" fill={bull} />
            <text x="315.5" y={currentY + 3} textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="700" fontFamily="monospace">
              {livePrice}
            </text>
          </svg>
        </div>

        {/* Right L2 Orderbook DOM */}
        <div
          style={{
            background: panelBg,
            border: `1px solid ${border}`,
            borderRadius: '8px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', fontWeight: 700, color: textMuted }}>
            <span>PRICE</span>
            <span>SIZE</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {asks.map((a) => (
              <div key={a.px} style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontFamily: 'monospace', padding: '3px 4px' }}>
                <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${a.pct}%`, background: 'rgba(242,54,69,0.16)', borderRadius: '2px' }} />
                <span style={{ color: bear, zIndex: 1, fontWeight: 600 }}>{a.px}</span>
                <span style={{ color: textMuted, zIndex: 1 }}>{a.sz}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'monospace',
              color: bull,
              padding: '4px 0',
              borderTop: `1px solid ${border}`,
              borderBottom: `1px solid ${border}`,
            }}
          >
            {livePrice} ▲
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {bids.map((b) => (
              <div key={b.px} style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontFamily: 'monospace', padding: '3px 4px' }}>
                <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${b.pct}%`, background: 'rgba(8,153,129,0.18)', borderRadius: '2px' }} />
                <span style={{ color: bull, zIndex: 1, fontWeight: 600 }}>{b.px}</span>
                <span style={{ color: textMuted, zIndex: 1 }}>{b.sz}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Execution & Quant Metrics Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr', gap: '8px' }}>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px', fontFamily: 'monospace' }}>
          <span style={{ color: bull, fontWeight: 700 }}>FILLED BUY 150 QTY</span>
          <span style={{ color: textMuted }}>@ {livePrice}</span>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
          <span style={{ color: textMuted, fontWeight: 700 }}>SHARPE</span>
          <span style={{ color: bull, fontWeight: 800 }}>2.84</span>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
          <span style={{ color: textMuted, fontWeight: 700 }}>WIN RATE</span>
          <span style={{ color: ema9Color, fontWeight: 800 }}>71.4%</span>
        </div>
      </div>
    </div>
  );
};
