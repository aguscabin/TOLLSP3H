import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Prospect } from '../types/workbook';

export type BrowserNotificationPermission =
  | 'default'
  | 'granted'
  | 'denied'
  | 'unsupported';

export interface IntakeNotificationItem {
  id: string;
  namaUsaha: string;
  namaKtp: string;
  noWa: string;
  daftarProduk: string;
  createdAtMs: number;
  unread: boolean;
}

function getTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'object' && value !== null) {
    const maybeTs = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      return maybeTs.toMillis();
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000;
    }
  }
  return 0;
}

function playIntakeChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [659.25, 880]; // E5 -> A5 gentle two-note chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.3);
    });
  } catch {
    // Ignore autoplay restriction errors
  }
}

async function triggerNativeNotification(title: string, body: string, tag: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch {
    try {
      new Notification(title, options);
    } catch {
      // Ignore environments where direct Notification constructor is restricted
    }
  }
}

function readSeenIds(storageKey: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set();
}

function writeSeenIds(storageKey: string, ids: Set<string>) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(ids).slice(-200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function useIntakeNotifications(
  uid: string | null,
  prospects: Prospect[],
  prospectsLoaded: boolean,
) {
  const storageKey = uid ? `tools_p3h_read_intake_${uid}` : null;

  const [readIds, setReadIds] = useState<Set<string>>(() =>
    storageKey ? readSeenIds(storageKey) : new Set(),
  );
  const [activeToast, setActiveToast] = useState<IntakeNotificationItem | null>(null);
  const [permission, setPermission] = useState<BrowserNotificationPermission>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const knownIdsRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    knownIdsRef.current = null;
    if (storageKey) {
      setReadIds(readSeenIds(storageKey));
    } else {
      setReadIds(new Set());
    }
  }, [storageKey]);

  const intakeItems = useMemo<IntakeNotificationItem[]>(() => {
    return prospects
      .filter((p) => Boolean(p.intakeToken && p.intakeToken.trim().length > 0))
      .map((p) => ({
        id: p.id,
        namaUsaha: p.namaUsaha,
        namaKtp: p.namaKtp,
        noWa: p.noWa,
        daftarProduk: p.daftarProduk,
        createdAtMs: getTimestampMs(p.createdAt),
        unread: !readIds.has(p.id),
      }))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [prospects, readIds]);

  const unreadCount = useMemo(
    () => intakeItems.filter((item) => item.unread).length,
    [intakeItems],
  );

  // Detect brand-new live submissions after initial snapshot settles
  useEffect(() => {
    if (!uid || !prospectsLoaded) return;

    const currentIntake = prospects.filter(
      (p) => Boolean(p.intakeToken && p.intakeToken.trim().length > 0),
    );

    if (knownIdsRef.current === null) {
      knownIdsRef.current = new Set(currentIntake.map((p) => p.id));
      return;
    }

    const newlyArrived = currentIntake.filter((p) => !knownIdsRef.current!.has(p.id));
    for (const p of currentIntake) {
      knownIdsRef.current.add(p.id);
    }

    if (newlyArrived.length === 0) return;

    const latest = newlyArrived[0];
    const item: IntakeNotificationItem = {
      id: latest.id,
      namaUsaha: latest.namaUsaha,
      namaKtp: latest.namaKtp,
      noWa: latest.noWa,
      daftarProduk: latest.daftarProduk,
      createdAtMs: getTimestampMs(latest.createdAt) || Date.now(),
      unread: true,
    };

    setActiveToast(item);
    playIntakeChime();

    const bodyText =
      newlyArrived.length > 1
        ? `${latest.namaUsaha} (${latest.namaKtp}) dan ${newlyArrived.length - 1} calon PU lain baru mengisi formulir.`
        : `${latest.namaUsaha} — ${latest.namaKtp}${latest.noWa ? ` (${latest.noWa})` : ''} baru mengisi Form Calon PU.`;

    void triggerNativeNotification(
      'Calon PU Baru Masuk — TOOLS P3H',
      bodyText,
      `intake-${latest.id}`,
    );

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast((curr) => (curr?.id === item.id ? null : curr));
    }, 14000);
  }, [uid, prospects, prospectsLoaded]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const markAsRead = useCallback(
    (id: string) => {
      setReadIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        if (storageKey) writeSeenIds(storageKey, next);
        return next;
      });
    },
    [storageKey],
  );

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const item of intakeItems) {
        next.add(item.id);
      }
      if (storageKey) writeSeenIds(storageKey, next);
      return next;
    });
  }, [intakeItems, storageKey]);

  const dismissToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported' as const;
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        playIntakeChime();
        void triggerNativeNotification(
          'Notifikasi TOOLS P3H Aktif',
          'Anda akan menerima pemberitahuan otomatis setiap kali Calon PU mengisi link formulir.',
          'tools-p3h-ready',
        );
      }
      return result;
    } catch {
      return permission;
    }
  }, [permission]);

  return {
    items: intakeItems,
    unreadCount,
    activeToast,
    permission,
    requestPermission,
    markAsRead,
    markAllAsRead,
    dismissToast,
  };
}
