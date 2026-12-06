import { useEffect, useMemo, useRef, useState } from 'react';
import API from '../../lib/api.js';

export default function useWorkspaceData(auth, pathname) {
  const [shipments, setShipments] = useState([]);
  const [shipmentsLoaded, setShipmentsLoaded] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [addressesLoaded, setAddressesLoaded] = useState(false);
  const [payments, setPayments] = useState([]);
  const [paymentsLoaded, setPaymentsLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All shipments');
  const [tracking, setTracking] = useState(null);
  const userId = auth?.id || null;
  const activeUserId = useRef(userId);
  const loadedUserId = useRef(userId);
  const pendingRequests = useRef(new Set());
  activeUserId.current = userId;

  useEffect(() => {
    const userChanged = loadedUserId.current !== userId;
    if (userChanged) {
      loadedUserId.current = userId;
      pendingRequests.current.clear();
      setShipments([]);
      setShipmentsLoaded(false);
      setAddresses([]);
      setAddressesLoaded(false);
      setPayments([]);
      setPaymentsLoaded(false);
    }

    if (!userId) return;

    const needsShipments = [
      '/dashboard',
      '/shipments',
      '/book',
      '/addresses',
      '/payments',
      '/settings',
    ].includes(pathname);
    const needsAddresses = ['/addresses', '/book'].includes(pathname);
    const needsPayments = pathname === '/payments';

    const load = (resource, setter, setLoaded, alreadyLoaded, required) => {
      const requestKey = `${userId}:${resource}`;
      if (!required || (!userChanged && alreadyLoaded) || pendingRequests.current.has(requestKey))
        return;

      pendingRequests.current.add(requestKey);
      fetch(`${API}/${resource}`, { credentials: 'include' })
        .then(response => (response.ok ? response.json() : null))
        .then(data => {
          if (activeUserId.current !== userId || !Array.isArray(data)) return;
          setter(data);
          setLoaded(true);
        })
        .catch(() => {})
        .finally(() => {
          pendingRequests.current.delete(requestKey);
          if (resource === 'addresses' && activeUserId.current === userId) setLoaded(true);
        });
    };

    load('shipments', setShipments, setShipmentsLoaded, shipmentsLoaded, needsShipments);
    load('addresses', setAddresses, setAddressesLoaded, addressesLoaded, needsAddresses);
    load('payments', setPayments, setPaymentsLoaded, paymentsLoaded, needsPayments);
  }, [
    userId,
    pathname,
    shipmentsLoaded,
    addressesLoaded,
    paymentsLoaded,
  ]);

  const visibleShipments = useMemo(
    () =>
      shipments.filter(
        shipment =>
          (statusFilter === 'All shipments' || shipment.status === statusFilter) &&
          `${shipment.id} ${shipment.awb} ${shipment.recipient} ${shipment.provider}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [shipments, statusFilter, query],
  );

  const addBookedShipment = shipment => {
    if (!shipment) return;
    setShipments(current => [shipment, ...current.filter(item => item.id !== shipment.id)]);
    setPayments(current => [
      {
        id: shipment.paymentId,
        shipmentId: shipment.id,
        carrier: shipment.provider,
        amount: shipment.amount,
        currency: 'INR',
        method: 'upi',
        status: 'used',
        createdAt: shipment.createdAt,
      },
      ...current.filter(payment => payment.shipmentId !== shipment.id),
    ]);
  };

  return {
    shipments,
    setShipments,
    addresses,
    setAddresses,
    addressesLoaded,
    payments,
    setPayments,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    tracking,
    setTracking,
    visibleShipments,
    addBookedShipment,
  };
}
