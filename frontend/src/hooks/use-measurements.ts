import { useState, useEffect, useRef, useCallback } from 'react';
import type { PowerMeterReading, Alarm } from '@/lib/mockData';

const WS_URL = 'ws://127.0.0.1:8000/ws';
const RECONNECT_DELAY = 3000;
const PING_INTERVAL = 25000;

export function useMeasurements() {
  const [data, setData] = useState<PowerMeterReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();
  const pingTimer = useRef<ReturnType<typeof setInterval>>();

  const connect = useCallback(() => {
    // Clean up any previous instance
    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Connected');
      // Keep-alive ping
      pingTimer.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
        }
      }, PING_INTERVAL);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        if (msg.type === 'measurements' && Array.isArray(msg.data)) {
          setData(msg.data);
          setLoading(false);
        }

        if (msg.type === 'alarms' && Array.isArray(msg.data)) {
          setAlarms(prev => {
            const newAlarms: Alarm[] = msg.data.map((a: any) => {
              if (a.status === 'ACTIVE') {
                return {
                  id: a.id,
                  type: a.type,
                  message: a.message,
                  value: a.value,
                  threshold: a.threshold,
                  timestamp: a.timestamp,
                  acknowledged: false,
                  severity: a.severity as 'warning' | 'critical',
                } satisfies Alarm;
              }
              return null;
            }).filter(Boolean) as Alarm[];

            // Mark resolved alarms
            const resolvedIds = msg.data
              .filter((a: any) => a.status === 'RESOLVED')
              .map((a: any) => a.id);

            const updated = prev.map(alarm =>
              resolvedIds.includes(alarm.id)
                ? { ...alarm, acknowledged: true }
                : alarm
            );

            // Add only genuinely new alarms (avoid duplicates)
            const existingIds = new Set(updated.map(a => a.id));
            const toAdd = newAlarms.filter(a => !existingIds.has(a.id));

            // Fire browser push notification for each new alarm
            for (const alarm of toAdd) {
              showPushNotification(alarm);
            }

            return [...toAdd, ...updated];
          });
        }
      } catch (err) {
        console.error('[WS] Parse error:', err);
      }
    };

    ws.onclose = () => {
      console.log('[WS] Disconnected — reconnecting…');
      clearInterval(pingTimer.current);
      reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY);
    };

    ws.onerror = (err) => {
      console.error('[WS] Error:', err);
      ws.close();
    };
  }, []);

  useEffect(() => {
    // Request notification permission on mount
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Register service worker for push notifications
    registerServiceWorker();

    connect();

    return () => {
      clearTimeout(reconnectTimer.current);
      clearInterval(pingTimer.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  const latest = data.length > 0 ? data[data.length - 1] : null;

  return { data, loading, latest, alarms, setAlarms };
}

// ── Push notification helpers ────────────────────────────────────────
function showPushNotification(alarm: Alarm) {
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const icon = alarm.severity === 'critical' ? '🔴' : '🟡';

  // Try service-worker based notification first, fall back to Notification API
  if (navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SHOW_NOTIFICATION',
      title: `${icon} ${alarm.type} Alert`,
      body: alarm.message,
      tag: alarm.id,
    });
  } else {
    new Notification(`${icon} ${alarm.type} Alert`, {
      body: alarm.message,
      tag: alarm.id,
      requireInteraction: alarm.severity === 'critical',
    });
  }
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('/sw.js');
  } catch (err) {
    console.warn('Service worker registration failed:', err);
  }
}