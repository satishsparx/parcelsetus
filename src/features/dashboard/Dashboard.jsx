import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  Package,
  Plus,
  Search,
  Sparkles,
  Truck,
} from 'lucide-react';
import { Metric, PageTitle, ShipmentTable } from '../../components/shared.jsx';
function Dashboard({ user, shipments, go, setTracking }) {
  const count = s => shipments.filter(x => x.status === s).length;
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
    .format(new Date())
    .toUpperCase();
  const delivered = count('Delivered');
  const transit = shipments.filter(x => ['In transit', 'Out for delivery'].includes(x.status)).length;
  const needsAttention = count('Exception');
  return (
    <>
      <PageTitle
        eyebrow={today}
        title={`${greeting}, ${firstName} 👋`}
        subtitle="Here’s what’s happening with your shipments today."
        action={
          <button className="button-primary" onClick={() => go('Book shipment')}>
            <Plus size={17} /> Book a shipment
          </button>
        }
      />
      <div className="overview-toolbar">
        <p className="overview-note">
          Counts reflect the latest shipment statuses in your workspace.
        </p>
      </div>
      <div className="metric-grid">
        <Metric
          label="Total shipments"
          value={shipments.length.toString().padStart(2, '0')}
          sub="Saved in your workspace"
          icon={Package}
          color="violet"
          showTrend={false}
        />
        <Metric
          label="Delivered"
          value={delivered.toString().padStart(2, '0')}
          sub="Current status"
          icon={Check}
          color="green"
          showTrend={false}
        />
        <Metric
          label="In transit"
          value={transit.toString().padStart(2, '0')}
          sub="In transit or out for delivery"
          icon={Truck}
          color="blue"
          showTrend={false}
        />
        <Metric
          label="Needs attention"
          value={needsAttention.toString().padStart(2, '0')}
          sub="Marked as exception"
          icon={Activity}
          color="orange"
          showTrend={false}
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel shipment-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent shipments</h2>
              <p>A quick look at your latest activity</p>
            </div>
            <button className="text-link" onClick={() => go('Shipments')}>
              View all shipments <ArrowRight size={14} />
            </button>
          </div>
          <ShipmentTable shipments={shipments.slice(0, 5)} setTracking={setTracking} compact />
        </section>
        <aside className="right-column">
          <section className="panel actions-panel">
            <div className="panel-heading">
              <div>
                <h2>Quick actions</h2>
                <p>Get things moving</p>
              </div>
              <Sparkles size={17} className="sparkle" />
            </div>
            <button className="quick-action primary-quick" onClick={() => go('Book shipment')}>
              <div className="quick-icon">
                <Plus size={18} />
              </div>
              <span>
                <b>Book a shipment</b>
                <small>Create a new shipment</small>
              </span>
              <ArrowRight size={16} />
            </button>
            <button className="quick-action" onClick={() => go('Shipments')}>
              <div className="quick-icon muted">
                <Search size={17} />
              </div>
              <span>
                <b>Track a shipment</b>
                <small>Find a parcel by AWB</small>
              </span>
              <ArrowRight size={16} />
            </button>
            <button className="quick-action" onClick={() => go('Address book')}>
              <div className="quick-icon muted">
                <MapPin size={17} />
              </div>
              <span>
                <b>Manage addresses</b>
                <small>Your saved locations</small>
              </span>
              <ArrowRight size={16} />
            </button>
          </section>
          <section className="shipping-tip">
            <div className="tip-top">
              <div className="tip-icon">
                <Sparkles size={16} />
              </div>
              <span>SHIPPING TIP</span>
              <ArrowUpRight size={15} />
            </div>
            <h3>Save more on every shipment</h3>
            <p>Compare delivery speeds and prices from all your couriers before you book.</p>
            <button onClick={() => go('Book shipment')}>
              Compare courier rates <ArrowRight size={14} />
            </button>
            <div className="tip-decoration">✳</div>
          </section>
        </aside>
      </div>
    </>
  );
}
export default Dashboard;
