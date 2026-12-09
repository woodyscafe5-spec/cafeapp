import { useState, useEffect, useRef } from 'react';
import { searchCustomersApi, createCustomerApi } from '../api/customers.api';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { User, Plus, X, Check, UserPlus } from 'lucide-react';

export function CustomerResolveField({ selectedCustomer, onSelectCustomer, onClearCustomer }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Quick Inline Create state if no match found
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [createError, setCreateError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const searchTimeoutRef = useRef(null);
  const wrapperRef = useRef(null);

  // Handle live debounced search as user types (and recent list when focused)
  const fetchCustomers = async (searchText) => {
    setIsSearching(true);
    try {
      const results = await searchCustomersApi(searchText);
      setSuggestions((results || []).slice(0, 8));
      setShowDropdown(true);
    } catch (err) {
      console.error('Customer lookup error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (selectedCustomer) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    if (!query.trim()) {
      return;
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(() => {
      fetchCustomers(query.trim());
    }, 250);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [query, selectedCustomer]);

  // Hide dropdown on pointer outside (works for both touch and mouse)
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, []);

  const handleSelect = (customer) => {
    onSelectCustomer(customer);
    setQuery('');
    setSuggestions([]);
    setShowDropdown(false);
  };

  const handleImplicitCreate = (inputVal) => {
    setIsCreating(true);
    setShowDropdown(false);
    const trimmed = inputVal.trim();
    if (/^\d{10}$/.test(trimmed)) {
      setNewPhone(trimmed);
      setNewName('');
    } else {
      setNewName(trimmed);
      setNewPhone('');
    }
  };

  const handleCreateNewCustomer = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!newName.trim() || !newPhone.trim()) {
      setCreateError('Customer Name and Phone number are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createCustomerApi({
        name: newName.trim(),
        phone: newPhone.trim()
      });
      onSelectCustomer(created);
      setIsCreating(false);
      setNewName('');
      setNewPhone('');
      setQuery('');
    } catch (err) {
      setCreateError(err.message || 'Failed to create customer');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (selectedCustomer) {
    return (
      <div style={{
        backgroundColor: 'rgba(46, 125, 79, 0.1)',
        border: '1px solid var(--color-success)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-2) var(--space-3)',
        minHeight: '48px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-sm)', minWidth: 0 }}>
          <User size={18} color="var(--color-success)" style={{ flexShrink: 0 }} />
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <strong style={{ color: 'var(--color-text-primary)' }}>{selectedCustomer.name}</strong>
            <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-xs)' }}>
              {selectedCustomer.phone}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClearCustomer}
          style={{
            minWidth: '44px',
            minHeight: '44px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--color-danger)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 'var(--radius-sm)'
          }}
          aria-label="Detach Customer"
        >
          <X size={18} />
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      {!isCreating ? (
        <div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-2)' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Input
                label="Customer Search & Attach (Name or Mobile #)"
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (!val.trim()) {
                    fetchCustomers('');
                  }
                }}
                onFocus={() => fetchCustomers(query.trim())}
                placeholder="Tap to browse or type name / mobile..."
              />
              {isSearching && (
                <span style={{ position: 'absolute', right: '12px', top: '34px', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                  Searching...
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleImplicitCreate(query)}
              style={{ minHeight: '44px', padding: '0 var(--space-3)', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <Plus size={16} /> New
            </Button>
          </div>

          {/* Search Results Dropdown */}
          {showDropdown && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-card)',
              maxHeight: '260px',
              overflowY: 'auto',
              zIndex: 100,
              marginTop: '4px'
            }}>
              {suggestions.length > 0 ? (
                <>
                  {!query.trim() && (
                    <div style={{ padding: '6px 12px', fontSize: '11px', fontWeight: 700, color: 'var(--color-text-secondary)', backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                      Recent Customers
                    </div>
                  )}
                  {suggestions.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelect(c)}
                      style={{
                        width: '100%',
                        minHeight: '48px',
                        padding: '10px 12px',
                        fontSize: 'var(--text-sm)',
                        cursor: 'pointer',
                        border: 'none',
                        borderBottom: '1px solid var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        textAlign: 'left'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--color-brand)' }}>{c.name}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                          {c.phone}
                          {typeof c.visitCount === 'number' && ` • ${c.visitCount} visit${c.visitCount === 1 ? '' : 's'}`}
                          {typeof c.totalSpendPaise === 'number' && c.totalSpendPaise > 0 && ` • ₹${(c.totalSpendPaise / 100).toFixed(0)}`}
                        </div>
                      </div>
                      <Check size={16} color="var(--color-success)" style={{ flexShrink: 0 }} />
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => handleImplicitCreate(query)}
                    style={{
                      width: '100%',
                      minHeight: '48px',
                      padding: '10px 12px',
                      fontSize: 'var(--text-xs)',
                      cursor: 'pointer',
                      border: 'none',
                      color: 'var(--color-brand)',
                      fontWeight: 700,
                      backgroundColor: 'rgba(59, 110, 201, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      textAlign: 'left'
                    }}
                  >
                    <UserPlus size={16} /> {query.trim() ? `+ Create new customer for "${query}"` : '+ Create new customer'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleImplicitCreate(query)}
                  style={{
                    width: '100%',
                    minHeight: '48px',
                    padding: '10px 12px',
                    fontSize: 'var(--text-xs)',
                    cursor: 'pointer',
                    border: 'none',
                    backgroundColor: 'var(--color-surface)',
                    color: 'var(--color-brand)',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    textAlign: 'left'
                  }}
                >
                  <UserPlus size={16} /> {query.trim() ? `No match found. Tap to create & attach "${query}"` : 'No customers yet. Tap to create one'}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Inline Quick Customer Create Form */
        <form onSubmit={handleCreateNewCustomer} style={{ backgroundColor: 'var(--color-bg)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-brand)' }}>
          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-brand)', marginBottom: 'var(--space-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Register & Attach New Customer</span>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              style={{ minWidth: '36px', minHeight: '36px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={16} />
            </button>
          </div>

          {createError && <div style={{ color: 'var(--color-danger)', fontSize: '12px', marginBottom: '6px' }}>{createError}</div>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
            <Input
              placeholder="Customer Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <Input
              type="tel"
              inputMode="tel"
              placeholder="Phone Number"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <Button type="button" variant="secondary" onClick={() => setIsCreating(false)} style={{ minHeight: '44px', padding: '0 var(--space-3)', fontSize: 'var(--text-xs)' }}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} style={{ minHeight: '44px', padding: '0 var(--space-3)', fontSize: 'var(--text-xs)' }}>
              {isSubmitting ? 'Saving...' : 'Save & Attach'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
