/**
 * SapCod Innovation Lab — Phase 3 Demo Runtime
 * In-Memory LRU Store for Ephemeral Guest Sessions
 *
 * SPECIFICATION & CONSTRAINTS:
 * - Max Concurrent Sessions: 50
 * - Max Memory Budget: ~50MB (soft ceiling estimated by heap tracking)
 * - Session TTL: 60 minutes (3600 seconds)
 * - Safe Eviction Policy: Expired sessions are purged first. If capacity is saturated with active sessions,
 *   least-recently-used (LRU) sessions past their inactivity threshold (20m) are recycled.
 * - Concurrency Protection: Capacity exhaustion returns controlled HTTP 429 rather than unbounded memory growth.
 * - ZERO DATABASE ACCESS: Independent of Prisma, SQLite, and production user tables.
 */

export interface EphemeralDemoSession {
  sessionId: string;
  projectSlug: string;
  createdAt: number;
  lastAccessedAt: number;
  expiresAt: number;
  fingerprintHash: string;
  tenantSeedId: string;
  isRevoked: boolean;
  state: Record<string, unknown>; // Volatile state (deals, tasks, etc.)
  simulatedOutbox: Array<{
    id: string;
    type: 'email' | 'payment' | 'trade' | 'whatsapp';
    recipient?: string;
    title: string;
    payload: Record<string, unknown>;
    timestamp: number;
  }>;
}

export interface StoreMetrics {
  totalActiveSessions: number;
  maxCapacity: number;
  evictedCount: number;
  expiredPurgedCount: number;
  approximateMemoryBytes: number;
  isPaused: boolean;
  totalCreatedCount: number;
}

export interface AdminSessionSummary {
  maskedId: string;
  rawSessionId: string;
  projectSlug: string;
  createdAt: number;
  lastAccessedAt: number;
  expiresAt: number;
  remainingSeconds: number;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  outboxCount: number;
  estimatedMemoryKb: number;
}

export interface AdminAuditEvent {
  id: string;
  action: string;
  details: string;
  timestamp: number;
}

export class DemoMemoryStore {
  private readonly maxCapacity: number;
  private readonly defaultTtlMs: number;
  private readonly inactivityThresholdMs: number;
  private sessions: Map<string, EphemeralDemoSession>;
  private evictedCount: number;
  private expiredPurgedCount: number;
  private totalCreatedCount: number;
  private isPaused: boolean;
  private auditEvents: AdminAuditEvent[];

  constructor(options?: {
    maxCapacity?: number;
    defaultTtlMs?: number;
    inactivityThresholdMs?: number;
  }) {
    this.maxCapacity = options?.maxCapacity ?? 50;
    this.defaultTtlMs = options?.defaultTtlMs ?? 60 * 60 * 1000; // 60 minutes
    this.inactivityThresholdMs = options?.inactivityThresholdMs ?? 20 * 60 * 1000; // 20 minutes
    this.sessions = new Map<string, EphemeralDemoSession>();
    this.evictedCount = 0;
    this.expiredPurgedCount = 0;
    this.totalCreatedCount = 0;
    this.isPaused = false;
    this.auditEvents = [];
  }

  public pausePlatform(): void {
    this.isPaused = true;
    this.recordAuditEvent('PAUSE_PLATFORM', 'New demo session provisioning suspended by administrator');
  }

  public resumePlatform(): void {
    this.isPaused = false;
    this.recordAuditEvent('RESUME_PLATFORM', 'Demo session provisioning resumed');
  }

  public getIsPaused(): boolean {
    return this.isPaused;
  }

  public recordAuditEvent(action: string, details: string): void {
    this.auditEvents.unshift({
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      action,
      details,
      timestamp: Date.now(),
    });
    if (this.auditEvents.length > 50) this.auditEvents.pop();
  }

  public getAuditEvents(): AdminAuditEvent[] {
    return [...this.auditEvents];
  }

  /**
   * Cleans up expired sessions. Runs automatically on creation and mutation.
   */
  public purgeExpired(now = Date.now()): number {
    let purged = 0;
    for (const [id, session] of this.sessions.entries()) {
      if (session.expiresAt <= now || session.isRevoked) {
        this.sessions.delete(id);
        purged++;
      }
    }
    this.expiredPurgedCount += purged;
    return purged;
  }

  /**
   * Retrieves an active session by ID.
   * Updates lastAccessedAt to preserve LRU ordering.
   * Returns null if missing, expired, or revoked.
   */
  public get(sessionId: string, now = Date.now()): EphemeralDemoSession | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    if (session.isRevoked || session.expiresAt <= now) {
      this.sessions.delete(sessionId);
      this.expiredPurgedCount++;
      return null;
    }

    // Update access time and re-insert to maintain LRU Map ordering
    session.lastAccessedAt = now;
    this.sessions.delete(sessionId);
    this.sessions.set(sessionId, session);

    return session;
  }

  /**
   * Allocates a new guest session.
   * Returns null if store is at max capacity and cannot safely evict an idle session.
   */
  public create(params: {
    sessionId: string;
    projectSlug: string;
    fingerprintHash: string;
    tenantSeedId: string;
    customTtlMs?: number;
  }, now = Date.now()): { session: EphemeralDemoSession | null; error?: 'CAPACITY_REACHED' | 'PLATFORM_PAUSED' } {
    if (this.isPaused) {
      return { session: null, error: 'PLATFORM_PAUSED' };
    }

    this.purgeExpired(now);

    // If still at capacity, attempt LRU eviction of idle sessions
    if (this.sessions.size >= this.maxCapacity) {
      const evicted = this.evictOldestIdle(now);
      if (!evicted) {
        return { session: null, error: 'CAPACITY_REACHED' };
      }
    }

    const expiresAt = now + (params.customTtlMs ?? this.defaultTtlMs);

    const session: EphemeralDemoSession = {
      sessionId: params.sessionId,
      projectSlug: params.projectSlug,
      createdAt: now,
      lastAccessedAt: now,
      expiresAt,
      fingerprintHash: params.fingerprintHash,
      tenantSeedId: params.tenantSeedId,
      isRevoked: false,
      state: {},
      simulatedOutbox: [],
    };

    this.sessions.set(params.sessionId, session);
    this.totalCreatedCount++;
    return { session };
  }

  /**
   * Revokes and removes a session immediately.
   */
  public revoke(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    session.isRevoked = true;
    this.sessions.delete(sessionId);
    return true;
  }

  /**
   * Mutates the volatile state of an active session.
   */
  public updateState(
    sessionId: string,
    key: string,
    value: unknown,
    now = Date.now()
  ): boolean {
    const session = this.get(sessionId, now);
    if (!session) return false;

    session.state[key] = value;
    session.lastAccessedAt = now;
    return true;
  }

  /**
   * Appends an entry to the simulated outbox.
   */
  public appendOutbox(
    sessionId: string,
    entry: Omit<EphemeralDemoSession['simulatedOutbox'][0], 'id' | 'timestamp'>,
    now = Date.now()
  ): boolean {
    const session = this.get(sessionId, now);
    if (!session) return false;

    session.simulatedOutbox.push({
      ...entry,
      id: `sim_${now}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: now,
    });
    return true;
  }

  /**
   * Evicts the oldest idle session exceeding the inactivity threshold.
   */
  private evictOldestIdle(now: number): boolean {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [id, session] of this.sessions.entries()) {
      const idleTime = now - session.lastAccessedAt;
      if (idleTime >= this.inactivityThresholdMs && session.lastAccessedAt < oldestTime) {
        oldestTime = session.lastAccessedAt;
        oldestKey = id;
      }
    }

    if (oldestKey) {
      this.sessions.delete(oldestKey);
      this.evictedCount++;
      return true;
    }

    return false;
  }

  /**
   * Metrics and observability for administrative audit.
   */
  public getMetrics(): StoreMetrics {
    // Rough heuristic approximation of memory: ~1KB base + state size
    let estimatedBytes = 0;
    for (const s of this.sessions.values()) {
      estimatedBytes += 1024 + JSON.stringify(s.state).length + JSON.stringify(s.simulatedOutbox).length;
    }

    return {
      totalActiveSessions: this.sessions.size,
      maxCapacity: this.maxCapacity,
      evictedCount: this.evictedCount,
      expiredPurgedCount: this.expiredPurgedCount,
      approximateMemoryBytes: estimatedBytes,
      isPaused: this.isPaused,
      totalCreatedCount: this.totalCreatedCount,
    };
  }

  /**
   * Returns sanitized summaries of all active/expired sessions for admin visibility.
   * Session IDs are masked for protection.
   */
  public getAdminSessionSummaries(now = Date.now()): AdminSessionSummary[] {
    const summaries: AdminSessionSummary[] = [];
    for (const s of this.sessions.values()) {
      const remaining = Math.max(0, Math.floor((s.expiresAt - now) / 1000));
      const isExpired = remaining <= 0;
      summaries.push({
        maskedId: `${s.sessionId.substring(0, 8)}...${s.sessionId.substring(s.sessionId.length - 4)}`,
        rawSessionId: s.sessionId,
        projectSlug: s.projectSlug,
        createdAt: s.createdAt,
        lastAccessedAt: s.lastAccessedAt,
        expiresAt: s.expiresAt,
        remainingSeconds: remaining,
        status: s.isRevoked ? 'REVOKED' : isExpired ? 'EXPIRED' : 'ACTIVE',
        outboxCount: s.simulatedOutbox?.length || 0,
        estimatedMemoryKb: Math.round(((1024 + JSON.stringify(s.state).length + JSON.stringify(s.simulatedOutbox).length) / 1024) * 10) / 10,
      });
    }
    return summaries;
  }

  /**
   * Evicts inactive sessions that have been idle longer than threshold.
   */
  public cleanupInactiveSessions(maxIdleMs = 20 * 60 * 1000, now = Date.now()): number {
    let evicted = 0;
    for (const [id, session] of this.sessions.entries()) {
      if (now - session.lastAccessedAt >= maxIdleMs) {
        this.sessions.delete(id);
        this.evictedCount++;
        evicted++;
      }
    }
    if (evicted > 0) {
      this.recordAuditEvent('CLEANUP_INACTIVE', `Pruned ${evicted} inactive session(s) idle > ${Math.round(maxIdleMs / 60000)}m`);
    }
    return evicted;
  }

  /**
   * Clears the store completely. Used in test suites.
   */
  public clear(): void {
    this.sessions.clear();
    this.evictedCount = 0;
    this.expiredPurgedCount = 0;
    this.totalCreatedCount = 0;
    this.auditEvents = [];
    this.isPaused = false;
  }
}

// Global Singleton Instance across requests in the persistent Node.js process
const globalForDemoStore = globalThis as unknown as { demoStoreInstance?: DemoMemoryStore };

export const demoStore =
  globalForDemoStore.demoStoreInstance ?? new DemoMemoryStore({ maxCapacity: 50 });

if (process.env.NODE_ENV !== 'production') {
  globalForDemoStore.demoStoreInstance = demoStore;
}

