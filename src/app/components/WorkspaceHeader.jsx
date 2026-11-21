import { Bell, ChevronDown, ChevronRight, Menu, Search } from 'lucide-react';
import ThemeSelector from '../theme/ThemeSelector.jsx';

export default function WorkspaceHeader({
  user,
  page,
  onSearch,
  onNotify,
  onOpenMobileNav,
  onNavigate,
}) {
  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'PS';

  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onOpenMobileNav} aria-label="Open menu">
        <Menu size={19} />
      </button>
      <div className="breadcrumb">
        Workspace <ChevronRight size={14} /> <b>{page}</b>
      </div>
      <div className="top-actions">
        <div className="search-global">
          <Search size={16} />
          <input
            placeholder="Search anything..."
            onChange={event => onSearch(event.target.value)}
          />
          <kbd>⌘ K</kbd>
        </div>
        <ThemeSelector className="workspace-theme-selector" />
        <button className="icon-button" aria-label="Notifications" onClick={onNotify}>
          <Bell size={18} />
          <i />
        </button>
        <div className="top-divider" />
        <button
          className="top-profile"
          onClick={() => onNavigate('Settings')}
          aria-label={`Open profile settings for ${user?.fullName || 'your account'}`}
          title={user?.fullName || 'Profile settings'}
        >
          <div className="profile-avatar small">{initials}</div>
          <ChevronDown size={14} />
        </button>
      </div>
    </header>
  );
}
