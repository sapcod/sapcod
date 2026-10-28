'use client';

import React from 'react';
import {
  TrendUpIcon,
  LiquidityIcon,
  SecurityShieldIcon,
  BigDataCloudIcon,
  RetinaScanIcon,
  DecentralizationIcon,
  BitcoinIcon,
  EthereumIcon,
  StockExchangeIcon,
  WalletIcon,
  GrowthPlantIcon,
  StatisticsIcon,
} from './AttachedIcons';

interface TickerData {
  id: string;
  icon: React.ReactNode;
  tag: string;
  tagColor?: string;
  label: string;
  value: string;
  indicator?: 'green' | 'blue';
}

const TICKER_ITEMS: TickerData[] = [
  {
    id: 't-1',
    icon: <TrendUpIcon size={32} badge={true} badgeVariant="mint" />,
    tag: 'ALGO LATENCY',
    label: 'Sub-second Order Fill',
    value: '< 42ms',
    indicator: 'green',
  },
  {
    id: 't-2',
    icon: <LiquidityIcon size={32} badge={true} badgeVariant="cyan" animated={true} />,
    tag: 'LIQUIDITY',
    label: '24h Algorithmic Vol',
    value: '$14.8M+',
    indicator: 'blue',
  },
  {
    id: 't-3',
    icon: <SecurityShieldIcon size={32} badge={true} badgeVariant="blue" />,
    tag: 'SECURITY',
    label: 'Military Grade Protection',
    value: 'AES-256 / ISO 27001',
    indicator: 'green',
  },
  {
    id: 't-4',
    icon: <BigDataCloudIcon size={32} badge={true} badgeVariant="mint" />,
    tag: 'AI AGENTS',
    label: 'Autonomous Worker Threads',
    value: '1,420 Active',
    indicator: 'blue',
  },
  {
    id: 't-5',
    icon: <RetinaScanIcon size={32} badge={true} badgeVariant="cyan" />,
    tag: 'NEURAL RAG',
    label: 'Inference Velocity',
    value: '180ms Latency',
    indicator: 'green',
  },
  {
    id: 't-6',
    icon: <StockExchangeIcon size={32} badge={true} badgeVariant="mint" />,
    tag: 'BROKER SYNC',
    label: 'Zerodha, Angel & IBKR Bridges',
    value: '100% Websocket SLA',
    indicator: 'green',
  },
  {
    id: 't-7',
    icon: <DecentralizationIcon size={32} badge={true} badgeVariant="purple" />,
    tag: 'MESH ARCHITECTURE',
    label: 'High-Availability Multi-Region',
    value: 'Zero Single Point of Failure',
    indicator: 'blue',
  },
  {
    id: 't-8',
    icon: <BitcoinIcon size={32} badge={true} badgeVariant="amber" />,
    tag: 'CRYPTO ENGINE',
    label: 'Automated Arbitrage Routing',
    value: 'Sub-50ms Swaps',
    indicator: 'green',
  },
  {
    id: 't-9',
    icon: <EthereumIcon size={32} badge={true} badgeVariant="blue" />,
    tag: 'SMART CONTRACTS',
    label: 'EVM Execution Optimization',
    value: '-34% Gas Overhead',
    indicator: 'blue',
  },
  {
    id: 't-10',
    icon: <StatisticsIcon size={32} badge={true} badgeVariant="cyan" />,
    tag: 'PLATFORM UPTIME',
    label: 'Production Fleet Health',
    value: '99.9% Uptime',
    indicator: 'green',
  },
  {
    id: 't-11',
    icon: <WalletIcon size={32} badge={true} badgeVariant="blue" />,
    tag: 'FINTECH SAAS',
    label: 'Global Dual-Currency Billing',
    value: 'USD ($) & INR (₹)',
    indicator: 'green',
  },
  {
    id: 't-12',
    icon: <GrowthPlantIcon size={32} badge={true} badgeVariant="mint" />,
    tag: 'COMPOUNDING ROI',
    label: 'Enterprise Organic Growth',
    value: '+340% YoY Lift',
    indicator: 'green',
  },
];

export default function MotionTicker() {
  return null;
}
