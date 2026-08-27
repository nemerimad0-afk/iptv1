import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ChannelsView } from './components/ChannelsView';
import { CategoriesView } from './components/CategoriesView';
import { UsersView } from './components/UsersView';
import { PlaylistsView } from './components/PlaylistsView';
import { LiveConnectionsView } from './components/LiveConnectionsView';
import { MonitoringView } from './components/MonitoringView';
import { NotificationsView } from './components/NotificationsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { UserPortalView } from './components/UserPortalView';
import { StandaloneSubscriberPortal } from './components/StandaloneSubscriberPortal';
import { ChannelModal } from './components/ChannelModal';
import { UserModal } from './components/UserModal';
import { PlaylistModal } from './components/PlaylistModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { ImportChannelsModal } from './components/ImportChannelsModal';
import { LoginView } from './components/LoginView';
import { api } from './services/api';
import { 
  Channel, 
  Category, 
  SubscriberUser, 
  PlaylistPackage, 
  ActiveConnection, 
  Notification, 
  StreamCheckLog, 
  DashboardStats,
  ServerSettings
} from './types';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('iptv_auth_token') === 'authenticated';
  });
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCheckingStreams, setIsCheckingStreams] = useState<boolean>(false);

  // Core Data State
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<SubscriberUser[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistPackage[]>([]);
  const [connections, setConnections] = useState<ActiveConnection[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [logs, setLogs] = useState<StreamCheckLog[]>([]);
  const [serverHost, setServerHost] = useState<string>(window.location.origin);
  const [serverSettings, setServerSettings] = useState<ServerSettings | null>(null);

  // Modals state
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [channelToEdit, setChannelToEdit] = useState<Channel | null>(null);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<SubscriberUser | null>(null);

  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [playlistToEdit, setPlaylistToEdit] = useState<PlaylistPackage | null>(null);

  const [previewChannel, setPreviewChannel] = useState<Channel | null>(null);

  // Fetch all core data
  const fetchData = useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    try {
      const [
        statsData,
        channelsData,
        categoriesData,
        usersData,
        playlistsData,
        connectionsData,
        notificationsData,
        logsData,
        settingsData
      ] = await Promise.all([
        api.getDashboardStats().catch(() => null),
        api.getChannels().catch(() => []),
        api.getCategories().catch(() => []),
        api.getUsers().catch(() => []),
        api.getPlaylists().catch(() => []),
        api.getConnections().catch(() => []),
        api.getNotifications().catch(() => []),
        api.getStreamLogs().catch(() => []),
        api.getSettings().catch(() => null)
      ]);

      if (statsData) setStats(statsData);
      setChannels(channelsData);
      setCategories(categoriesData);
      setUsers(usersData);
      setPlaylists(playlistsData);
      setConnections(connectionsData);
      setNotifications(notificationsData);
      setLogs(logsData);
      if (settingsData) {
        setServerSettings(settingsData);
        if (settingsData.host_url && !settingsData.host_url.includes('localhost') && !settingsData.host_url.includes('0.0.0.0')) {
          setServerHost(settingsData.host_url.replace(/\/$/, ''));
        } else {
          setServerHost(window.location.origin);
        }
      }
    } catch (err) {
      console.error('Error loading IPTV data:', err);
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Auto-refresh connections and notifications every 15 seconds
    const interval = setInterval(() => {
      fetchData(true);
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchData]);

  // Route & Secret Path matching
  const currentPath = window.location.pathname.toLowerCase();
  const configuredAdminPath = (serverSettings?.admin_path || '/admin').toLowerCase();
  
  // Is this the designated secret admin URL?
  const isSecretAdminRoute = currentPath === configuredAdminPath || 
                              currentPath.startsWith(configuredAdminPath + '/') || 
                              currentPath === '/admin' || 
                              currentPath.startsWith('/admin/');
  
  // If user navigated specifically to secret admin URL and is not authenticated -> show Admin Login
  // Otherwise, if not authenticated -> show Standalone Subscriber Portal on root & all normal visitor paths
  const shouldShowAdminLogin = isSecretAdminRoute && !isAuthenticated;
  const shouldShowSubscriberPortal = !isAuthenticated && !isSecretAdminRoute;

  // Channel Actions
  const handleSaveChannel = async (channelData: Partial<Channel>) => {
    if (channelToEdit) {
      await api.updateChannel(channelToEdit.id, channelData);
    } else {
      await api.createChannel(channelData);
    }
    await fetchData(true);
  };

  const handleDeleteChannel = async (id: string) => {
    if (window.confirm('هل أنت متأكد من رغبتك في حذف هذه القناة ومصدر البث؟')) {
      await api.deleteChannel(id);
      await fetchData(true);
    }
  };

  const handleDeleteChannelsBatch = async (channelIds: string[]) => {
    await api.deleteChannelsBatch(channelIds);
    await fetchData(true);
  };

  const handleClearAllChannels = async () => {
    await api.clearAllChannels();
    await fetchData(true);
  };

  const handleExportBackup = async () => {
    try {
      const res = await fetch('/api/database/export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iptv_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export backup:', err);
      alert('فشل تصدير النسخة الاحتياطية');
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const jsonData = JSON.parse(text);
      const res = await api.importFullDatabase(jsonData);
      if (res.success) {
        alert(`تمت استعادة النسخة الاحتياطية بنجاح! تم استعادة ${res.channelsCount} قناة.`);
        await fetchData(true);
      } else {
        alert('فشل استيراد النسخة الاحتياطية');
      }
    } catch (err) {
      console.error('Failed to import backup:', err);
      alert('الملف المحدد غير صالح كنسخة احتياطية JSON');
    }
  };

  const handleToggleChannelActive = async (id: string) => {
    await api.toggleChannel(id);
    await fetchData(true);
  };

  const handleCheckSingleChannel = async (id: string) => {
    await api.checkChannel(id);
    await fetchData(true);
  };

  const handleCheckAllChannels = async () => {
    setIsCheckingStreams(true);
    try {
      await api.checkAllStreams();
      await fetchData(true);
    } finally {
      setIsCheckingStreams(false);
    }
  };

  // User Actions
  const handleSaveUser = async (userData: any) => {
    if (userToEdit) {
      await api.updateUser(userToEdit.id, userData);
    } else {
      await api.createUser(userData);
    }
    await fetchData(true);
  };

  const handleDeleteUser = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الحساب؟ ستتوقف بيانات M3U وXtream التابعة له فوراً.')) {
      await api.deleteUser(id);
      await fetchData(true);
    }
  };

  const handleRenewUser = async (id: string, days: number) => {
    await api.renewUser(id, days);
    await fetchData(true);
  };

  const handleToggleUserStatus = async (id: string) => {
    await api.toggleUserStatus(id);
    await fetchData(true);
  };

  // Category Actions
  const handleAddCategory = async (catData: Partial<Category>) => {
    await api.createCategory(catData);
    await fetchData(true);
  };

  const handleUpdateCategory = async (id: string, catData: Partial<Category>) => {
    await api.updateCategory(id, catData);
    await fetchData(true);
  };

  const handleDeleteCategory = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا التصنيف؟')) {
      await api.deleteCategory(id);
      await fetchData(true);
    }
  };

  // Playlist Actions
  const handleSavePlaylist = async (plData: Partial<PlaylistPackage>) => {
    if (playlistToEdit) {
      await api.updatePlaylist(playlistToEdit.id, plData);
    } else {
      await api.createPlaylist(plData);
    }
    await fetchData(true);
  };

  const handleDeletePlaylist = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الباقة؟')) {
      await api.deletePlaylist(id);
      await fetchData(true);
    }
  };

  // Connection Actions
  const handleKillConnection = async (connId: string) => {
    await api.killConnection(connId);
    await fetchData(true);
  };

  // Notifications Actions
  const handleMarkNotificationRead = async (id: string) => {
    await api.markNotificationRead(id);
    await fetchData(true);
  };

  const handleMarkAllNotificationsRead = async () => {
    await api.markAllNotificationsRead();
    await fetchData(true);
  };

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadNotificationsCount = safeNotifications.filter(n => !(n.is_read || n.read)).length;

  // Render standalone subscriber portal if requested or on root when hidden
  if (shouldShowSubscriberPortal) {
    return <StandaloneSubscriberPortal />;
  }

  if (!isAuthenticated) {
    return <LoginView onLogin={setIsAuthenticated} />;
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans antialiased overflow-hidden selection:bg-indigo-500 selection:text-white">
      {/* Sidebar */}
      <Sidebar
        currentView={currentView}
        onSelectView={setCurrentView}
        unreadNotificationsCount={unreadNotificationsCount}
        activeConnectionsCount={(connections || []).length}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header Bar */}
        <Header
          currentView={currentView}
          onSelectView={setCurrentView}
          unreadCount={unreadNotificationsCount}
          notifications={safeNotifications}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenAddChannel={() => {
            setChannelToEdit(null);
            setIsChannelModalOpen(true);
          }}
          onOpenAddUser={() => {
            setUserToEdit(null);
            setIsUserModalOpen(true);
          }}
          onCheckAllStreams={handleCheckAllChannels}
          isCheckingStreams={isCheckingStreams}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onClearNotifications={async () => {
            await api.clearNotifications();
            fetchData(true);
          }}
          serverHost={serverHost}
        />

        {/* Dynamic Main View Content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 custom-scrollbar">
          {isLoading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
              <p className="text-xs font-semibold">جارِ تحميل بيانات لوحة التحكم والمصادر...</p>
            </div>
          ) : (
            <>
              {currentView === 'dashboard' && (
                <DashboardView
                  stats={stats}
                  channels={channels}
                  connections={connections}
                  notifications={safeNotifications}
                  onNavigate={setCurrentView}
                  onOpenAddChannel={() => {
                    setChannelToEdit(null);
                    setIsChannelModalOpen(true);
                  }}
                  onOpenAddUser={() => {
                    setUserToEdit(null);
                    setIsUserModalOpen(true);
                  }}
                  onPreviewChannel={(ch) => setPreviewChannel(ch)}
                />
              )}

              {currentView === 'channels' && (
                <ChannelsView
                  channels={channels}
                  categories={categories}
                  onOpenAddModal={() => {
                    setChannelToEdit(null);
                    setIsChannelModalOpen(true);
                  }}
                  onOpenImportModal={() => setIsImportModalOpen(true)}
                  onEditChannel={(ch) => {
                    setChannelToEdit(ch);
                    setIsChannelModalOpen(true);
                  }}
                  onDeleteChannel={handleDeleteChannel}
                  onDeleteChannelsBatch={handleDeleteChannelsBatch}
                  onClearAllChannels={handleClearAllChannels}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  onToggleActive={handleToggleChannelActive}
                  onCheckChannel={handleCheckSingleChannel}
                  onCheckAllChannels={handleCheckAllChannels}
                  onPreviewChannel={(ch) => setPreviewChannel(ch)}
                  isCheckingAll={isCheckingStreams}
                />
              )}

              {currentView === 'categories' && (
                <CategoriesView
                  categories={categories}
                  channels={channels}
                  onAddCategory={handleAddCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                />
              )}

              {currentView === 'users' && (
                <UsersView
                  users={users}
                  playlists={playlists}
                  onOpenAddModal={() => {
                    setUserToEdit(null);
                    setIsUserModalOpen(true);
                  }}
                  onEditUser={(u) => {
                    setUserToEdit(u);
                    setIsUserModalOpen(true);
                  }}
                  onDeleteUser={handleDeleteUser}
                  onRenewUser={handleRenewUser}
                  onToggleUserStatus={handleToggleUserStatus}
                  serverHost={serverHost}
                />
              )}

              {currentView === 'playlists' && (
                <PlaylistsView
                  playlists={playlists}
                  channels={channels}
                  categories={categories}
                  onOpenAddModal={() => {
                    setPlaylistToEdit(null);
                    setIsPlaylistModalOpen(true);
                  }}
                  onEditPlaylist={(pl) => {
                    setPlaylistToEdit(pl);
                    setIsPlaylistModalOpen(true);
                  }}
                  onDeletePlaylist={handleDeletePlaylist}
                />
              )}

              {(currentView === 'connections' || currentView === 'live_connections') && (
                <LiveConnectionsView
                  connections={connections}
                  onRefresh={() => fetchData(true)}
                  onKillConnection={handleKillConnection}
                />
              )}

              {currentView === 'monitoring' && (
                <MonitoringView
                  channels={channels}
                  logs={logs}
                  onCheckAll={handleCheckAllChannels}
                  onCheckSingle={handleCheckSingleChannel}
                  onPreview={(ch) => setPreviewChannel(ch)}
                  isChecking={isCheckingStreams}
                />
              )}

              {currentView === 'notifications' && (
                <NotificationsView
                  notifications={notifications}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                />
              )}

              {currentView === 'reports' && (
                <ReportsView
                  channels={channels}
                  users={users}
                  logs={logs}
                />
              )}

              {currentView === 'settings' && (
                <SettingsView 
                  serverHost={serverHost} 
                  onUpdateServerHost={(newHost) => setServerHost(newHost)} 
                />
              )}

              {currentView === 'subscriber_portal' && (
                <UserPortalView
                  users={users}
                  channels={channels}
                  categories={categories}
                  serverHost={serverHost}
                  onPreviewChannel={(ch) => setPreviewChannel(ch)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Global Modals */}
      <ChannelModal
        isOpen={isChannelModalOpen}
        onClose={() => {
          setIsChannelModalOpen(false);
          setChannelToEdit(null);
        }}
        onSave={handleSaveChannel}
        channelToEdit={channelToEdit}
        categories={categories}
      />

      <UserModal
        isOpen={isUserModalOpen}
        onClose={() => {
          setIsUserModalOpen(false);
          setUserToEdit(null);
        }}
        onSave={handleSaveUser}
        userToEdit={userToEdit}
        categories={categories}
        playlists={playlists}
        channels={channels}
      />

      <PlaylistModal
        isOpen={isPlaylistModalOpen}
        onClose={() => {
          setIsPlaylistModalOpen(false);
          setPlaylistToEdit(null);
        }}
        onSave={handleSavePlaylist}
        playlistToEdit={playlistToEdit}
        channels={channels}
        categories={categories}
      />

      <ImportChannelsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        categories={categories}
        onSuccess={async () => {
          await fetchData(true);
        }}
      />

      <VideoPlayerModal
        isOpen={!!previewChannel}
        onClose={() => setPreviewChannel(null)}
        channel={previewChannel}
      />
    </div>
  );
}
