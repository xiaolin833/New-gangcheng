import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, chatApi } from '../api';
import { useAuth } from './AuthContext';
import type { NotificationMessage } from '../types';

interface NotificationContextValue {
  unreadTotal: number;
  offlineCount: number;
  banners: NotificationMessage[];
  permissionTip: boolean;
  dismissBanner: (id: string) => void;
  clearOffline: () => void;
  refreshNotifications: () => Promise<void>;
  enableNotifications: () => Promise<void>;
  dismissPermissionTip: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [offlineCount, setOfflineCount] = useState(0);
  const [banners, setBanners] = useState<NotificationMessage[]>([]);
  const [permissionTip, setPermissionTip] = useState(false);
  const seenRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Record<string, number>>({});

  const dismissBanner = useCallback((id: string) => {
    setBanners((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const clearOffline = useCallback(() => setOfflineCount(0), []);

  const enableNotifications = useCallback(async () => {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    if (result !== 'granted') {
      setPermissionTip(false);
      if (user) localStorage.setItem(`xgc_notif_tip_${user.id}`, '1');
    }
    if (result === 'granted') setPermissionTip(false);
  }, [user]);

  const dismissPermissionTip = useCallback(() => {
    setPermissionTip(false);
    if (user) localStorage.setItem(`xgc_notif_tip_${user.id}`, '1');
  }, [user]);

  useEffect(() => {
    if (!user) {
      setPermissionTip(false);
      setUnreadTotal(0);
      setOfflineCount(0);
      setBanners([]);
      seenRef.current.clear();
      return;
    }
    if (
      'Notification' in window &&
      Notification.permission === 'default' &&
      !localStorage.getItem(`xgc_notif_tip_${user.id}`)
    ) {
      setPermissionTip(true);
    }
  }, [user]);

  const pushBanner = useCallback(
    (message: NotificationMessage) => {
      if (seenRef.current.has(message.id)) return;
      seenRef.current.add(message.id);
      const viewing =
        window.location.pathname === '/chat' &&
        new URLSearchParams(window.location.search).get('userId') === message.sender.id;
      if (viewing) return;

      setBanners((prev) => [...prev, message].slice(-2));
      timersRef.current[message.id] = window.setTimeout(() => {
        setBanners((prev) => prev.filter((m) => m.id !== message.id));
      }, 5200);

      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          const notice = new Notification(message.sender.userName, {
            body: message.content.slice(0, 20),
            tag: message.id,
          });
          notice.onclick = () => {
            window.focus();
            navigate(`/chat?userId=${message.sender.id}`);
            notice.close();
          };
        } catch {
          // 浏览器不支持时静默降级为页内横幅
        }
      }
    },
    [navigate],
  );

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await chatApi.notifications();
      setUnreadTotal(data.unreadTotal);
      data.messages.forEach(pushBanner);
      if (data.offlineCount > 0) setOfflineCount((count) => count + data.offlineCount);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) logout();
    }
  }, [user, pushBanner, logout]);

  useEffect(() => {
    if (!user) return;
    refreshNotifications();
    const timer = window.setInterval(refreshNotifications, 3000);
    return () => window.clearInterval(timer);
  }, [user, refreshNotifications]);

  useEffect(() => {
    if (!user) return;
    const beat = () => {
      chatApi
        .heartbeat()
        .then((data) => setUnreadTotal(data.unreadTotal))
        .catch(() => undefined);
    };
    beat();
    const timer = window.setInterval(beat, 25000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') beat();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [user]);

  useEffect(
    () => () => {
      Object.values(timersRef.current).forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      unreadTotal,
      offlineCount,
      banners,
      permissionTip,
      dismissBanner,
      clearOffline,
      refreshNotifications,
      enableNotifications,
      dismissPermissionTip,
    }),
    [
      unreadTotal,
      offlineCount,
      banners,
      permissionTip,
      dismissBanner,
      clearOffline,
      refreshNotifications,
      enableNotifications,
      dismissPermissionTip,
    ],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications 必须在 NotificationProvider 内使用');
  return ctx;
}
