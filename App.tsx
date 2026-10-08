import './global.css';

import React from 'react';

import { AppProviders } from '@/app/providers/AppProviders';

/**
 * PharmaFinder Greece — root entry.
 * All navigation, query, and safe-area providers live under AppProviders.
 */
export default function App() {
  return <AppProviders />;
}
