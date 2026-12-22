/**
 * Ripitoo Live Data Engine
 * Pluggable rate provider adapter, offline fallback detection, cache management, and honest status indicators.
 */

import { currencyService } from '../currency.js';

export const liveDataEngine = {
  cache: new Map(),
  ttlMs: 3600000, // 1 hour

  async fetchWithCache(key, fetcher, ttl = null) {
    const effectiveTtl = ttl || this.ttlMs;
    const now = Date.now();

    if (this.cache.has(key)) {
      const entry = this.cache.get(key);
      if (now - entry.timestamp < effectiveTtl) {
        return { data: entry.data, cached: true, timestamp: entry.timestamp };
      }
    }

    try {
      const data = await fetcher();
      this.cache.set(key, { data, timestamp: now });
      return { data, cached: false, timestamp: now };
    } catch (err) {
      if (this.cache.has(key)) {
        const stale = this.cache.get(key);
        return { data: stale.data, cached: true, isStale: true, timestamp: stale.timestamp, error: err.message };
      }
      throw err;
    }
  },

  getRateStatus(providerType = 'benchmark') {
    if (providerType === 'live') {
      return {
        badgeClass: 'badge bg-success',
        label: 'Live Exchange Rate',
        description: 'Retrieved from active live market endpoint.'
      };
    }
    if (providerType === 'manual') {
      return {
        badgeClass: 'badge bg-warning text-dark',
        label: 'Manual Custom Rate',
        description: 'User-specified manual exchange rate.'
      };
    }
    return {
      badgeClass: 'badge bg-info text-dark',
      label: 'Benchmark Reference Rate',
      description: 'Indicative central bank and market reference rates.'
    };
  },

  isOnline() {
    return typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true;
  }
};

export default liveDataEngine;
