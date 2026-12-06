import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Clock3,
  FileText,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { seedQuotes } from '../../data/carrierQuotes.js';
import { Field, ReviewBlock } from '../../components/shared.jsx';
import { providerLetter, providerTone } from '../../lib/carriers.js';
import { bookingSchema } from '../../lib/formSchemas.js';

let razorpayLoader;
const createShipmentId = () =>
  `SHP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoader) {
    razorpayLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = resolve;
      script.onerror = () =>
        reject(new Error('Could not load UPI checkout. Check your connection.'));
      document.body.appendChild(script);
    });
  }
  return razorpayLoader;
};

const normalizePhone = value => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
};

function BookingModal({ onClose, onBooked, addresses = [], shipments = [] }) {
  const preferredPickup = addresses.find(address => address.default) || addresses[0] || {};
  const [step, setStep] = useState(1),
    [selected, setSelected] = useState(null),
    [busy, setBusy] = useState(false),
    [paymentError, setPaymentError] = useState(''),
    [shipmentId, setShipmentId] = useState(createShipmentId),
    [paymentAttemptStarted, setPaymentAttemptStarted] = useState(false),
    [addressSearchPhone, setAddressSearchPhone] = useState(''),
    [rates, setRates] = useState(seedQuotes),
    [unavailableRates, setUnavailableRates] = useState([]),
    [rateNotice, setRateNotice] = useState(
      'Prices shown are sample estimates. Live provider rates become available after carrier API credentials are configured.',
    ),
    [form, setForm] = useState({
      pickupName:
        preferredPickup.contactName || preferredPickup.name || preferredPickup.label || '',
      pickupPhone: preferredPickup.phone || '',
      pickupAddress: preferredPickup.address || '',
      pickupPin: preferredPickup.pin || '',
      pickupCity: preferredPickup.city || '',
      pickupState: preferredPickup.state || '',
      recipient: '',
      phone: '',
      address: '',
      pin: '',
      city: '',
      state: '',
      weight: '500',
      length: '20',
      width: '15',
      height: '10',
      description: 'Merchandise',
      value: '1200',
      payment: 'Prepaid',
      cod: '',
      whatsappOptIn: false,
    });
  const {
    register,
    setValue,
    trigger,
    getFieldState,
    formState: { errors: formErrors },
  } = useForm({
    resolver: zodResolver(bookingSchema),
    mode: 'onTouched',
    defaultValues: form,
  });
  const [selectedPickupAddressId, setSelectedPickupAddressId] = useState(preferredPickup.id || '');
  const addressOptions = [
    ...addresses.map(address => ({ ...address, source: address.label || 'Saved address' })),
    ...shipments.flatMap(shipment => {
      const details = shipment.details;
      if (!details) return [];
      return [
        {
          contactName: details.pickupName,
          phone: details.pickupPhone,
          address: details.pickupAddress,
          pin: details.pickupPin,
          city: details.pickupCity,
          state: details.pickupState,
          source: 'Previous shipment',
        },
        {
          contactName: details.recipient,
          phone: details.phone,
          address: details.address,
          pin: details.destination,
          city: details.city,
          state: details.state,
          source: 'Previous shipment',
        },
      ];
    }),
  ].reduce((unique, address) => {
    if (!address.address || !address.pin || !normalizePhone(address.phone)) return unique;
    const key = `${normalizePhone(address.phone)}|${String(address.address).trim().toLowerCase()}|${address.pin}`;
    if (unique.some(item => item.key === key)) return unique;
    unique.push({ ...address, key });
    return unique;
  }, []);
  const searchDigits = normalizePhone(addressSearchPhone);
  const matchingAddresses =
    searchDigits.length >= 4
      ? addressOptions.filter(address => normalizePhone(address.phone).includes(searchDigits))
      : [];
  const applyAddressToForm = (address, isDestination) => {
    const values = isDestination
      ? {
          recipient: address.contactName || '',
          phone: address.phone || '',
          address: address.address || '',
          pin: address.pin || '',
          city: address.city || '',
          state: address.state || '',
        }
      : {
          pickupName: address.contactName || address.name || address.label || '',
          pickupPhone: address.phone || '',
          pickupAddress: address.address || '',
          pickupPin: address.pin || '',
          pickupCity: address.city || '',
          pickupState: address.state || '',
        };
    setForm(current => ({ ...current, ...values }));
    Object.entries(values).forEach(([name, value]) =>
      setValue(name, value, { shouldValidate: true, shouldDirty: true }),
    );
    const fields = isDestination
      ? ['recipient', 'phone', 'address', 'pin']
      : ['pickupName', 'pickupPhone', 'pickupAddress', 'pickupPin'];
    fields.forEach(field => trigger(field));
    if (!isDestination) setSelectedPickupAddressId(address.id || '');
    setAddressSearchPhone('');
  };
  useEffect(() => {
    if (step !== 3) return;
    let live = true;
    apiRequest('/rates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pickupPin: form.pickupPin,
        destinationPin: form.pin,
        weightGrams: form.weight,
        lengthCm: form.length,
        widthCm: form.width,
        heightCm: form.height,
        paymentType: form.payment,
      }),
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!live || !Array.isArray(data)) return;
        const available = data
          .filter(x => x.available)
          .map(x => ({
            ...x,
            days: x.estimatedDays,
            price: x.amount,
            tag:
              x.provider === 'India Post'
                ? 'Lowest price'
                : x.provider === 'Shadowfax'
                  ? 'Fastest'
                  : 'Best balance',
            tone:
              x.provider === 'India Post'
                ? 'green'
                : x.provider === 'Shadowfax'
                  ? 'orange'
                  : 'purple',
          }));
        const shadowfax = data.find(x => x.provider === 'Shadowfax');
        setUnavailableRates(
          shadowfax?.available
            ? []
            : [
                {
                  provider: 'Shadowfax',
                  service: 'Next Day Air',
                  reason: shadowfax?.reason || 'Not returned by the shipping API',
                },
              ],
        );
        if (available.length) {
          setRates(available);
          setSelected(null);
          setRateNotice('Rates are demo estimates until live carrier credentials are configured.');
        } else {
          setRates([]);
          setRateNotice(
            'No configured courier can serve this route. Check both PIN codes and parcel details.',
          );
        }
      })
      .catch(() => {
        if (live) {
          setUnavailableRates([]);
          setRateNotice(
            'Showing sample estimates. Start the API to check configured carrier services.',
          );
        }
      });
    return () => {
      live = false;
    };
  }, [
    step,
    form.pickupPin,
    form.pin,
    form.weight,
    form.length,
    form.width,
    form.height,
    form.payment,
  ]);
  const update = e => {
    const { name, value, type, checked } = e.target;
    setForm(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setValue(name, type === 'checkbox' ? checked : value, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };
  const next = async () => {
    const routeFields = [
      'pickupName',
      'pickupPhone',
      'pickupPin',
      'pickupAddress',
      'recipient',
      'phone',
      'pin',
      'address',
    ];
    const parcelFields = [
      'weight',
      'length',
      'width',
      'height',
      ...(form.payment === 'COD' ? ['cod'] : []),
    ];
    const fields = step === 1 ? routeFields : step === 2 ? parcelFields : [];
    const valid = await trigger(fields);
    if (!valid) {
      const firstInvalidField = fields.find(field => getFieldState(field).error);
      if (firstInvalidField)
        window.requestAnimationFrame(() =>
          document.querySelector(`[name="${firstInvalidField}"]`)?.focus(),
        );
      return;
    }
    setStep(step + 1);
  };
  const finish = async () => {
    if (selected === null) return;
    setBusy(true);
    setPaymentError('');
    const provider = rates[selected];
    try {
      if (!provider.quoteId)
        throw new Error('Choose a live courier quote before continuing to payment.');
      const orderResponse = await apiRequest('/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: provider.quoteId,
          provider: provider.provider,
          idempotencyKey: shipmentId,
          shipment: {
            recipient: form.recipient,
            phone: form.phone,
            address: form.address,
            destination: form.pin,
            city: form.city,
            state: form.state,
            pickupName: form.pickupName,
            pickupPhone: form.pickupPhone,
            pickupAddress: form.pickupAddress,
            pickupPin: form.pickupPin,
            pickupCity: form.pickupCity,
            pickupState: form.pickupState,
            weight: form.weight,
            length: form.length,
            width: form.width,
            height: form.height,
            description: form.description,
            value: form.value,
            paymentType: form.payment,
            codAmount: form.cod ? Number(form.cod) : 0,
            whatsappOptIn: form.whatsappOptIn,
          },
        }),
      });
      const orderData = await orderResponse.json();
      if (!orderResponse.ok) {
        const details = orderData.details
          ?.map(({ field, message }) => `${field.replace(/^shipment\./, '')}: ${message}`)
          .join('; ');
        throw new Error(
          details
            ? `${orderData.error} ${details}`
            : orderData.error || 'Could not start UPI checkout.',
        );
      }
      if (orderData.shipment) {
        onBooked(orderData.shipment);
        return;
      }
      setPaymentAttemptStarted(true);
      await loadRazorpay();
      if (!window.Razorpay) throw new Error('UPI checkout did not load. Please try again.');
      const checkout = new window.Razorpay({
        key: orderData.keyId,
        order_id: orderData.orderId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: orderData.name,
        description: orderData.description,
        theme: { color: '#705bd1' },
        modal: {
          ondismiss: () => setBusy(false),
        },
        handler: async response => {
          setBusy(true);
          try {
            const verifyResponse = await apiRequest('/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyResponse.json();
            if (!verifyResponse.ok)
              throw new Error(verifyData.error || 'Payment could not be verified yet.');
            onBooked(verifyData.shipment);
          } catch (error) {
            setPaymentError(error.message || 'Payment verification failed. You can retry shortly.');
            setBusy(false);
          }
        },
      });
      checkout.on('payment.failed', response => {
        setPaymentError(response.error?.description || 'UPI payment failed. Please try again.');
        setBusy(false);
      });
      checkout.open();
      setBusy(false);
    } catch (error) {
      setPaymentError(error.message || 'Could not start payment. Please try again.');
      setBusy(false);
    }
  };
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="booking-modal">
        <div className="modal-head">
          <div>
            <div className="eyebrow">NEW SHIPMENT</div>
            <h2>Let’s get it moving</h2>
            <p>Book a delivery in just a few simple steps.</p>
          </div>
          <button className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="stepper">
          {['Addresses', 'Package', 'Courier', 'Review', 'Payment'].map((x, i) => (
            <div
              className={`step-item ${step === i + 1 ? 'selected' : step > i + 1 ? 'complete' : ''}`}
              key={x}
            >
              <span>{step > i + 1 ? <Check size={13} /> : i + 1}</span>
              <b>{x}</b>
            </div>
          ))}
        </div>
        <div className="modal-body">
          {step === 1 && (
            <>
              <div className="section-kicker">01 — ROUTE DETAILS</div>
              <div className="address-lookup">
                <Field
                  label="Find a saved address by mobile number"
                  name="addressSearchPhone"
                  value={addressSearchPhone}
                  onChange={event => setAddressSearchPhone(event.target.value)}
                  placeholder="Enter the contact mobile number"
                  type="tel"
                />
                {searchDigits.length >= 4 && (
                  <div className="address-lookup-results" aria-live="polite">
                    {matchingAddresses.length ? (
                      matchingAddresses.map(address => (
                        <div className="address-lookup-result" key={address.key}>
                          <div className="address-lookup-copy">
                            <b>{address.contactName || 'Saved contact'}</b>
                            <span>{address.phone}</span>
                            <small>
                              {address.address}, {address.city ? `${address.city}, ` : ''}
                              {address.state ? `${address.state} ` : ''}
                              {address.pin}
                            </small>
                            <em>{address.source}</em>
                          </div>
                          <div className="address-lookup-actions">
                            <button
                              type="button"
                              onClick={() => applyAddressToForm(address, false)}
                            >
                              Use for pickup
                            </button>
                            <button type="button" onClick={() => applyAddressToForm(address, true)}>
                              Use for destination
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="address-lookup-empty">
                        No previous addresses match this number.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="route-columns">
                <fieldset className="form-card">
                  <legend>
                    <span className="pin-dot pickup-dot" />
                    Pickup from
                  </legend>
                  {addresses.length > 0 && (
                    <select
                      className="saved-address-select"
                      aria-label="Choose a saved pickup address"
                      value={selectedPickupAddressId}
                      onChange={event => {
                        const address = addresses.find(item => item.id === event.target.value);
                        if (address) applyAddressToForm(address, false);
                        else setSelectedPickupAddressId('');
                      }}
                    >
                      <option value="">Choose a saved pickup address</option>
                      {addresses.map(address => (
                        <option value={address.id} key={address.id}>
                          {address.label || address.contactName} · {address.pin}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="form-grid">
                    <Field
                      label="Contact name"
                      name="pickupName"
                      registration={register('pickupName')}
                      value={form.pickupName}
                      onChange={update}
                      error={formErrors.pickupName?.message}
                      required
                    />
                    <Field
                      label="Phone number"
                      name="pickupPhone"
                      registration={register('pickupPhone')}
                      value={form.pickupPhone}
                      onChange={update}
                      error={formErrors.pickupPhone?.message}
                      type="tel"
                      required
                    />
                    <Field
                      label="Pickup PIN code"
                      name="pickupPin"
                      registration={register('pickupPin')}
                      value={form.pickupPin}
                      onChange={update}
                      error={formErrors.pickupPin?.message}
                      inputMode="numeric"
                      required
                    />
                    <Field
                      label="City"
                      name="pickupCity"
                      registration={register('pickupCity')}
                      value={form.pickupCity}
                      onChange={update}
                    />
                    <Field
                      label="Full address"
                      name="pickupAddress"
                      registration={register('pickupAddress')}
                      value={form.pickupAddress}
                      onChange={update}
                      error={formErrors.pickupAddress?.message}
                      wide
                      required
                    />
                    <Field
                      label="State"
                      name="pickupState"
                      registration={register('pickupState')}
                      value={form.pickupState}
                      onChange={update}
                    />
                  </div>
                </fieldset>
                <fieldset className="form-card">
                  <legend>
                    <span className="pin-dot delivery-dot" />
                    Deliver to
                  </legend>
                  <div className="form-grid">
                    <Field
                      label="Recipient name"
                      name="recipient"
                      registration={register('recipient')}
                      value={form.recipient}
                      onChange={update}
                      error={formErrors.recipient?.message}
                      placeholder="e.g. Aisha Patel"
                      required
                    />
                    <Field
                      label="Phone number"
                      name="phone"
                      registration={register('phone')}
                      value={form.phone}
                      onChange={update}
                      error={formErrors.phone?.message}
                      placeholder="10-digit number"
                      type="tel"
                      required
                    />
                    <Field
                      label="Destination PIN code"
                      name="pin"
                      registration={register('pin')}
                      value={form.pin}
                      onChange={update}
                      error={formErrors.pin?.message}
                      placeholder="6-digit PIN"
                      inputMode="numeric"
                      required
                    />
                    <Field
                      label="City"
                      name="city"
                      registration={register('city')}
                      value={form.city}
                      onChange={update}
                      placeholder="City"
                    />
                    <Field
                      label="Full address"
                      name="address"
                      registration={register('address')}
                      value={form.address}
                      onChange={update}
                      error={formErrors.address?.message}
                      placeholder="House no., street, landmark"
                      wide
                      required
                    />
                    <Field
                      label="State"
                      name="state"
                      registration={register('state')}
                      value={form.state}
                      onChange={update}
                      placeholder="State"
                    />
                  </div>
                  <label className="whatsapp-opt-in">
                    <input
                      {...register('whatsappOptIn')}
                      type="checkbox"
                      name="whatsappOptIn"
                      checked={form.whatsappOptIn}
                      onChange={update}
                    />
                    <span>
                      <b>Send WhatsApp booking updates</b>
                      <small>
                        I confirm the recipient agrees to receive shipment updates on WhatsApp.
                      </small>
                    </span>
                  </label>
                </fieldset>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <div className="section-kicker">02 — PARCEL DETAILS</div>
              <div className="package-type">
                <label className="radio-card selected">
                  <input type="radio" name="type" defaultChecked />
                  <Box size={18} />
                  <span>
                    <b>Parcel</b>
                    <small>Goods & merchandise</small>
                  </span>
                </label>
                <label className="radio-card">
                  <input type="radio" name="type" />
                  <FileText size={18} />
                  <span>
                    <b>Document</b>
                    <small>Paper & documents</small>
                  </span>
                </label>
              </div>
              <div className="form-grid package-grid">
                <Field
                  label="Weight (grams)"
                  name="weight"
                  registration={register('weight')}
                  value={form.weight}
                  onChange={update}
                  error={formErrors.weight?.message}
                  type="number"
                  min="0.01"
                  required
                />
                <Field
                  label="Shipment value (₹)"
                  name="value"
                  registration={register('value')}
                  value={form.value}
                  onChange={update}
                />
                <Field
                  label="Length (cm)"
                  name="length"
                  registration={register('length')}
                  value={form.length}
                  onChange={update}
                  error={formErrors.length?.message}
                  type="number"
                  min="0.01"
                />
                <Field
                  label="Width (cm)"
                  name="width"
                  registration={register('width')}
                  value={form.width}
                  onChange={update}
                  error={formErrors.width?.message}
                  type="number"
                  min="0.01"
                />
                <Field
                  label="Height (cm)"
                  name="height"
                  registration={register('height')}
                  value={form.height}
                  onChange={update}
                  error={formErrors.height?.message}
                  type="number"
                  min="0.01"
                />
                <Field
                  label="Contents description"
                  name="description"
                  registration={register('description')}
                  value={form.description}
                  onChange={update}
                />
                <label className="form-field">
                  <span>Payment type</span>
                  <select
                    {...register('payment')}
                    name="payment"
                    value={form.payment}
                    onChange={update}
                  >
                    <option>Prepaid</option>
                    <option>COD</option>
                  </select>
                </label>
                {form.payment === 'COD' && (
                  <Field
                    label="COD amount (₹)"
                    name="cod"
                    registration={register('cod')}
                    value={form.cod}
                    onChange={update}
                    error={formErrors.cod?.message}
                    type="number"
                    min="0.01"
                    required
                  />
                )}
              </div>
              <div className="info-note">
                <ShieldCheck size={16} />
                Your parcel details help couriers provide accurate rates. Volumetric weight is
                calculated automatically.
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <div className="section-kicker">03 — AVAILABLE SERVICES</div>
              <div className="route-summary">
                <span>
                  <MapPin size={15} />
                  {form.pickupPin} · {form.pickupCity}
                </span>
                <ArrowRight size={14} />
                <span>
                  <MapPin size={15} />
                  {form.pin} · {form.city || 'Destination'}
                </span>
                <span className="route-weight">
                  <Box size={14} />
                  {form.weight} g
                </span>
              </div>
              <div className="rate-list">
                {rates.map((q, i) => (
                  <button
                    key={q.provider}
                    className={`rate-card ${selected === i ? 'chosen' : ''}`}
                    onClick={() => {
                      if (selected !== i && paymentAttemptStarted) {
                        setShipmentId(createShipmentId());
                        setPaymentAttemptStarted(false);
                      }
                      setSelected(i);
                    }}
                  >
                    <span className={`provider-mark large ${providerTone(q.provider)}`}>
                      {providerLetter(q.provider)}
                    </span>
                    <span className="rate-main">
                      <b>
                        {q.provider}
                        <small>{q.service || q.provider}</small>
                      </b>
                      <span className="rate-delivery">
                        <Clock3 size={14} />
                        {q.days}
                      </span>
                    </span>
                    <span className={`rate-tag ${q.tone}`}>{q.tag}</span>
                    <span className="rate-price">
                      <b>₹{q.price}</b>
                      <small>incl. taxes</small>
                    </span>
                    <span className={`radio-circle ${selected === i ? 'checked' : ''}`}>
                      {selected === i && <Check size={12} />}
                    </span>
                  </button>
                ))}
                {unavailableRates.map(q => (
                  <div className="rate-card unavailable" key={q.provider} aria-disabled="true">
                    <span className={`provider-mark large ${providerTone(q.provider)}`}>
                      {providerLetter(q.provider)}
                    </span>
                    <span className="rate-main">
                      <b>
                        {q.provider}
                        <small>{q.service}</small>
                      </b>
                      <span className="rate-delivery">Unavailable for this route</span>
                    </span>
                    <span className="rate-unavailable-reason">
                      {q.reason || 'Check the PIN codes'}
                    </span>
                  </div>
                ))}
              </div>
              <p className="quote-disclaimer">
                <ShieldCheck size={14} />
                {rateNotice}
              </p>
            </>
          )}
          {step === 4 && (
            <>
              <div className="section-kicker">04 — REVIEW BOOKING</div>
              <div className="confirm-banner">
                <div>
                  <Check size={18} />
                </div>
                <span>
                  <b>Everything looks good</b>
                  <small>Review your shipment before confirming.</small>
                </span>
              </div>
              <div className="review-grid">
                <ReviewBlock
                  icon={MapPin}
                  title="ROUTE"
                  lines={[
                    `${form.pickupName} · ${form.pickupPin}`,
                    `${form.recipient} · ${form.pin}`,
                    form.address,
                  ]}
                />
                <ReviewBlock
                  icon={Box}
                  title="PACKAGE"
                  lines={[
                    `${form.weight} g · ${form.length} × ${form.width} × ${form.height} cm`,
                    form.description,
                    `${form.payment}${form.payment === 'COD' ? ` · ₹${form.cod}` : ''}`,
                  ]}
                />
              </div>
              {selected !== null && (
                <div className="review-price">
                  <span>
                    Courier & service{' '}
                    <b>
                      {rates[selected].provider} ·{' '}
                      {rates[selected].service || rates[selected].provider}
                    </b>
                  </span>
                  <span>
                    Estimated delivery <b>{rates[selected].days}</b>
                  </span>
                  <span>
                    Shipping charge <b>₹{rates[selected].price}.00</b>
                  </span>
                  <strong>
                    Total payable <b>₹{rates[selected].price}.00</b>
                  </strong>
                </div>
              )}
            </>
          )}
          {step === 5 && (
            <>
              <div className="section-kicker">05 — SECURE UPI PAYMENT</div>
              <div className="upi-payment-card">
                <div className="upi-payment-heading">
                  <span className="upi-mark">UPI</span>
                  <div>
                    <b>Pay the shipping charge</b>
                    <small>Choose a UPI app in the secure checkout.</small>
                  </div>
                  <strong>₹{rates[selected]?.price}.00</strong>
                </div>
                <div className="upi-app-list" aria-label="Supported UPI apps">
                  {['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'More UPI apps'].map(app => (
                    <span key={app}>{app}</span>
                  ))}
                </div>
                <p>
                  Your payment is verified securely before the shipment is booked. COD collection,
                  if selected, is paid by the recipient to the courier separately.
                </p>
                <small className="upi-powered">UPI checkout powered by Razorpay</small>
              </div>
              {paymentError && <div className="auth-alert error payment-error">{paymentError}</div>}
            </>
          )}
        </div>
        <div className="modal-footer">
          <button
            className="button-secondary"
            disabled={busy}
            onClick={() => (step === 1 ? onClose() : setStep(step - 1))}
          >
            {step === 1 ? (
              'Cancel'
            ) : (
              <>
                <ArrowLeft size={15} /> Back
              </>
            )}
          </button>
          <span className="secure-note">
            <ShieldCheck size={14} />
            Secure booking
          </span>
          <button
            className="button-primary"
            disabled={
              (step === 3 && selected === null) || (step === 5 && selected === null) || busy
            }
            onClick={step === 5 ? finish : next}
          >
            {busy
              ? 'Booking…'
              : step === 5
                ? `Pay ₹${rates[selected]?.price}.00`
                : step === 3
                  ? 'Review booking'
                  : step === 4
                    ? 'Continue to payment'
                    : 'Continue'}
            {step !== 5 && <ArrowRight size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
}
export default BookingModal;
