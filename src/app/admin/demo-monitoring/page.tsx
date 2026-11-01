import React from 'react';
import { Metadata } from 'next';
import DemoMonitoringConsole from '@/components/admin/DemoMonitoringConsole';

export const metadata: Metadata = {
  title: 'Sandbox Demo Monitoring & Control | SapCod Innovation Lab Admin',
  description: 'Executive monitoring console for managing ephemeral in-memory guest demo sessions.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminDemoMonitoringPage() {
  return <DemoMonitoringConsole />;
}
