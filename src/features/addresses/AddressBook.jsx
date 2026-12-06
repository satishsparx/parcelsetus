import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPortal } from 'react-dom';
import { ArrowRight, MapPin, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { Field, PageTitle } from '../../components/shared.jsx';
import { addressFormSchema } from '../../lib/formSchemas.js';

const emptyForm = () => ({
  label: '',
  contactName: '',
  phone: '',
  address: '',
  pin: '',
  city: '',
  state: '',
  default: false,
});

function AddressBook({ addresses, setAddresses, notify }) {
  const [show, setShow] = useState(false);
  const [editingId, setEditingId] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors: validationErrors },
  } = useForm({
    resolver: zodResolver(addressFormSchema),
    defaultValues: emptyForm(),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async values => {
    const input = {
      label: values.label,
      contactName: values.contactName,
      phone: values.phone,
      address: values.address,
      pin: values.pin,
      city: values.city,
      state: values.state,
      type: 'Pickup',
      default: values.default || addresses.length === 0,
    };
    setBusy(true);
    setError('');
    try {
      const response = await apiRequest(
        `/addresses${editingId ? `/${encodeURIComponent(editingId)}` : ''}`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        },
      );
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(data?.error || 'Could not save this address.');
      setAddresses(current =>
        editingId
          ? current.map(address => (address.id === data.id ? data : address))
          : [data, ...current],
      );
      reset(emptyForm());
      setEditingId('');
      setShow(false);
      notify(editingId ? 'Pickup address updated.' : 'Address saved to your address book.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this address.');
    } finally {
      setBusy(false);
    }
  };
  const edit = address => {
    setEditingId(address.id);
    reset({
      label: address.label,
      contactName: address.contactName,
      phone: address.phone || '',
      address: address.address,
      pin: address.pin,
      city: address.city || '',
      state: address.state || '',
      default: Boolean(address.default),
    });
    setError('');
    setShow(true);
  };
  const remove = async address => {
    try {
      const response = await apiRequest(`/addresses/${encodeURIComponent(address.id)}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Could not remove this address.');
      }
      setAddresses(current => current.filter(item => item.id !== address.id));
      notify('Address removed.');
    } catch (removeError) {
      notify(removeError.message || 'Could not remove this address.', 'error');
    }
  };
  const addNew = () => {
    setEditingId('');
    reset(emptyForm());
    setError('');
    setShow(true);
  };
  return (
    <>
      <PageTitle
        eyebrow="YOUR SAVED LOCATIONS"
        title="Address book"
        subtitle="Save your frequent pickup and delivery addresses."
        action={
          <button className="button-primary" onClick={addNew}>
            <Plus size={17} /> Add address
          </button>
        }
      />
      <div className="address-info">
        <div>
          <div className="address-info-icon">
            <MapPin size={18} />
          </div>
          <span>
            <b>Ship faster with saved addresses</b>
            <small>Your addresses are private and only visible to your account.</small>
          </span>
        </div>
        <ShieldCheck size={18} />
      </div>
      <div className="address-grid">
        {addresses.map(a => (
          <div className="panel address-card" key={a.id}>
            <div className="address-card-top">
              <span className="address-type">
                <MapPin size={14} />
                {a.type || 'Pickup'}
              </span>
              <span className="address-actions">
                <button aria-label={`Edit ${a.label}`} onClick={() => edit(a)}>
                  <Pencil size={15} />
                </button>
                <button aria-label={`Remove ${a.label}`} onClick={() => remove(a)}>
                  <Trash2 size={15} />
                </button>
              </span>
            </div>
            <h3>
              {a.label}
              {a.default && <span>DEFAULT</span>}
            </h3>
            <b>{a.contactName}</b>
            <p>
              {a.address}
              <br />
              {a.city} {a.pin}
              {a.state && `, ${a.state}`}
            </p>
            <span className="address-phone">{a.phone}</span>
          </div>
        ))}
        {!addresses.length && (
          <div className="panel address-empty">
            <div>
              <MapPin size={22} />
            </div>
            <h3>No saved addresses yet</h3>
            <p>Add a pickup location to speed up your next booking.</p>
            <button className="button-secondary" onClick={addNew}>
              <Plus size={15} /> Add your first address
            </button>
          </div>
        )}
      </div>
      {show &&
        createPortal(
          <div className="modal-backdrop">
            <div className="address-modal">
              <div className="modal-head">
                <div>
                  <div className="eyebrow">ADDRESS BOOK</div>
                  <h2>{editingId ? 'Edit pickup address' : 'Add a new address'}</h2>
                  <p>Save a location for quicker bookings.</p>
                </div>
                <button
                  className="modal-close"
                  onClick={() => {
                    setShow(false);
                    setEditingId('');
                    reset(emptyForm());
                    setError('');
                  }}
                >
                  <X size={18} />
                </button>
              </div>
              <form className="form-grid" onSubmit={handleSubmit(save)} noValidate>
                <Field
                  label="Address label"
                  name="label"
                  registration={register('label')}
                  error={validationErrors.label?.message}
                  placeholder="e.g. Main warehouse"
                  required
                />
                <Field
                  label="Contact name"
                  name="contactName"
                  registration={register('contactName')}
                  error={validationErrors.contactName?.message}
                  required
                />
                <Field
                  label="Phone number"
                  name="phone"
                  registration={register('phone')}
                  type="tel"
                />
                <Field
                  label="PIN code"
                  name="pin"
                  registration={register('pin')}
                  error={validationErrors.pin?.message}
                  inputMode="numeric"
                  required
                />
                <Field
                  label="Full address"
                  name="address"
                  registration={register('address')}
                  error={validationErrors.address?.message}
                  wide
                  required
                />
                <Field label="City" name="city" registration={register('city')} />
                <Field label="State" name="state" registration={register('state')} />
                <label className="default-address-check">
                  <input type="checkbox" {...register('default')} />
                  Set as default pickup address
                </label>
                {error && <div className="auth-alert error address-form-error">{error}</div>}
                <div className="modal-footer address-form-footer">
                  <button
                    className="button-secondary"
                    type="button"
                    onClick={() => {
                      setShow(false);
                      setEditingId('');
                      reset(emptyForm());
                      setError('');
                    }}
                  >
                    Cancel
                  </button>
                  <button className="button-primary" type="submit" disabled={busy}>
                    {busy ? 'Saving…' : 'Save address'} <ArrowRight size={15} />
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
export default AddressBook;
