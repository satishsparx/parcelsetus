import BookingModal from '../../features/booking/BookingModal.jsx';
import TrackingModal from '../../features/shipments/TrackingModal.jsx';
import WorkspaceHeader from './WorkspaceHeader.jsx';
import WorkspaceSidebar from './WorkspaceSidebar.jsx';

export default function WorkspaceLayout({
  user,
  page,
  shipmentCount,
  mobileNav,
  onMobileNav,
  onNavigate,
  onLogout,
  onNotify,
  onSearch,
  children,
  bookingOpen,
  addresses,
  addressesLoaded,
  shipments,
  onBooked,
  tracking,
  onCloseTracking,
  notify,
}) {
  return (
    <div className="app-shell">
      <WorkspaceSidebar
        user={user}
        page={page}
        shipmentCount={shipmentCount}
        mobileNav={mobileNav}
        onCloseMobileNav={() => onMobileNav(false)}
        onNavigate={onNavigate}
        onLogout={onLogout}
        onNotify={onNotify}
      />
      <main className="main-area">
        <WorkspaceHeader
          user={user}
          page={page}
          onSearch={onSearch}
          onNotify={() => onNotify('You’re all caught up.')}
          onOpenMobileNav={() => onMobileNav(true)}
          onNavigate={onNavigate}
        />
        <div className="content-wrap">{children}</div>
      </main>
      {bookingOpen && addressesLoaded && (
        <BookingModal
          onClose={() => onNavigate('Overview')}
          addresses={addresses}
          shipments={shipments}
          onBooked={onBooked}
          notify={notify}
        />
      )}
      {tracking && <TrackingModal shipment={tracking} onClose={onCloseTracking} />}
    </div>
  );
}
