import React, { useState, useRef, useEffect } from 'react';
import { Bell, Settings, X, Check, CloudRain, Wind, ThermometerSun, Trash2 } from 'lucide-react';
import { User, Notification, NotificationConfig } from '../types';
import { mockDb } from '../services/mockDb';

interface NotificationCenterProps {
  user: User;
  onUpdateUser: (user: User) => void;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({ user, onUpdateUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowSettings(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = user.notifications.filter(n => !n.read).length;

  const handleMarkAsRead = (notificationId: string) => {
    const updatedUser = {
      ...user,
      notifications: user.notifications.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      )
    };
    mockDb.updateUserInDb(updatedUser);
    onUpdateUser(updatedUser);
  };

  const handleMarkAllRead = () => {
    const updatedUser = {
      ...user,
      notifications: user.notifications.map(n => ({ ...n, read: true }))
    };
    mockDb.updateUserInDb(updatedUser);
    onUpdateUser(updatedUser);
  };

  const handleClearAll = () => {
    const updatedUser = {
      ...user,
      notifications: []
    };
    mockDb.updateUserInDb(updatedUser);
    onUpdateUser(updatedUser);
  };

  const updateConfig = (key: keyof NotificationConfig, value: boolean) => {
    const updatedUser = {
      ...user,
      notificationConfig: {
        ...user.notificationConfig,
        [key]: value
      }
    };
    mockDb.updateUserInDb(updatedUser);
    onUpdateUser(updatedUser);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'rain': return <CloudRain className="w-4 h-4 text-blue-500" />;
      case 'wind': return <Wind className="w-4 h-4 text-slate-500" />;
      case 'temp': return <ThermometerSun className="w-4 h-4 text-amber-500" />;
      default: return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  // Helper for toggle switch
  const ToggleSwitch = ({ checked, onChange, disabled }: { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) => (
    <button 
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary ${
        checked ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-600'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`} />
    </button>
  );

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
      >
        <Bell className="w-6 h-6 text-slate-600 dark:text-slate-300" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center w-4 h-4 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-500 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700/50">
            <h3 className="font-semibold text-slate-800 dark:text-white">
              {showSettings ? 'Cài đặt thông báo' : 'Thông báo'}
            </h3>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 transition-colors"
              title={showSettings ? "Quay lại" : "Cài đặt"}
            >
              {showSettings ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
            </button>
          </div>

          {/* Content */}
          <div className="max-h-[400px] overflow-y-auto">
            {showSettings ? (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-slate-200 font-medium">Bật thông báo</span>
                  <ToggleSwitch 
                    checked={user.notificationConfig.enabled}
                    onChange={(checked) => updateConfig('enabled', checked)}
                  />
                </div>

                <hr className="border-slate-100" />

                <div className="space-y-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Loại cảnh báo nguy hiểm</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CloudRain className="w-5 h-5 text-blue-500" />
                      <span className="text-slate-700 dark:text-slate-300">Mưa & Giông</span>
                    </div>
                    <ToggleSwitch 
                      checked={user.notificationConfig.alertRain}
                      onChange={(checked) => updateConfig('alertRain', checked)}
                      disabled={!user.notificationConfig.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wind className="w-5 h-5 text-teal-500" />
                      <span className="text-slate-700 dark:text-slate-300">Gió lớn ({'>'} 20km/h)</span>
                    </div>
                    <ToggleSwitch 
                      checked={user.notificationConfig.alertWind}
                      onChange={(checked) => updateConfig('alertWind', checked)}
                      disabled={!user.notificationConfig.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ThermometerSun className="w-5 h-5 text-amber-500" />
                      <span className="text-slate-700 dark:text-slate-300">Nhiệt độ cao ({'>'} 32°C)</span>
                    </div>
                    <ToggleSwitch 
                      checked={user.notificationConfig.alertTemp}
                      onChange={(checked) => updateConfig('alertTemp', checked)}
                      disabled={!user.notificationConfig.enabled}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {user.notifications.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">
                    <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm">Không có thông báo mới</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-50 dark:divide-slate-700">
                    {user.notifications.slice().reverse().map((notif) => (
                      <li 
                        key={notif.id} 
                        className={`p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer ${!notif.read ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''}`}
                        onClick={() => handleMarkAsRead(notif.id)}
                      >
                        <div className="flex gap-3">
                          <div className="mt-1 flex-shrink-0">
                            {getIcon(notif.type)}
                          </div>
                          <div className="flex-grow">
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-medium text-slate-800 dark:text-slate-200 text-sm">{notif.city}</span>
                              <span className="text-xs text-slate-400">{formatTime(notif.timestamp)}</span>
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-snug">{notif.message}</p>
                          </div>
                          {!notif.read && (
                            <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          {!showSettings && user.notifications.length > 0 && (
            <div className="p-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 flex justify-between">
              <button 
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-primary hover:text-blue-700 flex items-center gap-1"
              >
                <Check className="w-3 h-3" /> Đánh dấu đã đọc
              </button>
              <button 
                onClick={handleClearAll}
                className="text-xs font-medium text-slate-500 hover:text-red-600 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Xóa tất cả
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;