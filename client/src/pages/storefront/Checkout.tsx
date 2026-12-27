import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Shield, Tag, Truck, ChevronRight, Building2, AlertTriangle, ShoppingBag, Mail, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { useCart } from '../../hooks/useCart';
import { usePincodeLookup } from '../../hooks/usePincodeLookup';
import { resolveItemVariantLabel } from '../../lib/variant';
import { useAtom, useSetAtom } from 'jotai';
import { userAtom } from '../../store/userAtom';
import { cartDrawerOpenAtom } from '../../store/cartAtom';
import type { Address, BusinessProfile, CartValidationResult } from '../../types';
import { BusinessProfileForm } from '../../components/shared/BusinessProfileForm';
import { toast } from 'sonner';
import { clsx } from 'clsx';

const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
const MAX_CHECKOUT_PAYMENT_LIMIT = 500_000; // ₹5 Lakhs maximum single-order payment limit

const loadRazorpay = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) { resolve(true); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const formatPrice = (p: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(p);

export default function Checkout() {
  const navigate = useNavigate();
  const { cartItems, clearCart } = useCart();
  const [user, setUser] = useAtom(userAtom);
  const setCartDrawerOpen = useSetAtom(cartDrawerOpenAtom);
  const [invoiceEmail, setInvoiceEmail] = useState(user?.email ?? '');
  const emailInitialized = useRef(Boolean(user?.email));
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [newAddress, setNewAddress] = useState({
    fullName: user?.name ?? '',
    phone: user?.phone ?? '',
    street: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    country: 'India',
  });
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [purchaseType, setPurchaseType] = useState<'personal' | 'company'>('personal');
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [authorizedRepresentative, setAuthorizedRepresentative] = useState(false);
  const [purchaseOrderReference, setPurchaseOrderReference] = useState('');
  const [showBusinessForm, setShowBusinessForm] = useState(false);

  useEffect(() => {
    if (!emailInitialized.current && user?.email) {
      setInvoiceEmail(user.email);
      emailInitialized.current = true;
    }
  }, [user?.email]);

  // Fetch saved addresses
  const { data: addressesRes } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api.get<Address[]>('/users/addresses'),
    enabled: !!user,
  });
  const addresses = useMemo(() => addressesRes?.data ?? [], [addressesRes?.data]);
  const { data: businessesRes } = useQuery({
    queryKey: ['businesses'],
    queryFn: () => api.get<BusinessProfile[]>('/businesses'),
    enabled: !!user,
  });
  const businesses = useMemo(() => businessesRes?.data ?? [], [businessesRes?.data]);
  useEffect(() => {
    if (!selectedAddressId && addresses.length > 0 && !useNewAddress) {
      setSelectedAddressId(addresses.find((address) => address.isDefault)?.id ?? addresses[0].id);
    }
  }, [addresses, selectedAddressId, useNewAddress]);
  useEffect(() => {
    if (!selectedBusinessId && businesses.length > 0) setSelectedBusinessId(businesses.find((business) => business.isDefault)?.id ?? businesses[0].id);
  }, [businesses, selectedBusinessId]);

  const selectedSavedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId),
    [addresses, selectedAddressId],
  );
  const activeShippingState = (
    useNewAddress || !selectedAddressId ? newAddress.state : (selectedSavedAddress?.state ?? '')
  ).trim();

  const { loading: pinLoading, error: pinError, resolvedPin } = usePincodeLookup(newAddress.pincode, {
    enabled: useNewAddress || addresses.length === 0,
    onResolved: (loc) => {
      setNewAddress((prev) => ({
        ...prev,
        city: loc.city || prev.city,
        district: loc.district || prev.district,
        state: loc.state || prev.state,
        country: loc.country || prev.country,
      }));
    },
  });

  // Cart validation
  const validateMutation = useMutation({
    mutationFn: (params?: { code?: string; state?: string }) =>
      api.post<CartValidationResult>('/cart/validate', {
        items: cartItems.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        couponCode: params?.code || undefined,
        purchaseType,
        placeOfSupplyState: params?.state || undefined,
      }),
  });

  const cart = validateMutation.data?.data;

  const estimatedSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + Number(item.salePrice ?? item.price) * item.quantity,
        0,
      ),
    [cartItems],
  );
  const totalUnits = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );
  const maxPaymentLimit = cart?.maxPaymentLimit ?? MAX_CHECKOUT_PAYMENT_LIMIT;
  const effectiveTotal = cart ? cart.total : estimatedSubtotal;
  const isPaymentLimitExceeded = cart
    ? (cart.paymentLimitExceeded ?? cart.total > maxPaymentLimit)
    : estimatedSubtotal > maxPaymentLimit;
  const excessAmount = Math.max(0, effectiveTotal - maxPaymentLimit);

  // Apply coupon
  const handleApplyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    validateMutation.mutate(
      { code, state: activeShippingState || undefined },
      {
        onSuccess: () => { setAppliedCoupon(code); toast.success(`Coupon "${code}" applied!`); },
        onError: (error: { message?: string }) => toast.error(error.message ?? 'Coupon could not be applied.'),
      },
    );
  };

  useEffect(() => {
    if (cartItems.length === 0) return;
    const timer = window.setTimeout(() => {
      validateMutation.mutate({
        code: appliedCoupon || undefined,
        state: activeShippingState || undefined,
      });
    }, 150);
    return () => window.clearTimeout(timer);
    // Recalculate whenever the authoritative cart, coupon, purchase type, or delivery state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartItems, appliedCoupon, purchaseType, activeShippingState]);

  const handleCheckout = async () => {
    if (!user) { navigate('/login'); return; }
    const trimmedEmail = invoiceEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error('Please enter a valid email address to receive your GST invoice.');
      return;
    }
    if (!cart) { toast.error('Please validate your cart first.'); return; }
    if (isPaymentLimitExceeded) {
      toast.error(
        `Payment Limit Exceeded: Order total (${formatPrice(effectiveTotal)}) exceeds the maximum limit of ${formatPrice(maxPaymentLimit)}.`,
      );
      return;
    }

    let shippingAddress =
      useNewAddress || !selectedAddressId
        ? newAddress
        : undefined;

    let shippingAddressId = !useNewAddress && selectedAddressId ? selectedAddressId : undefined;

    if (!shippingAddress && !shippingAddressId) {
      toast.error('Please select or enter a shipping address.');
      return;
    }
    if (purchaseType === 'company' && !selectedBusinessId) {
      toast.error('Select or add a business profile.');
      return;
    }
    if (purchaseType === 'company' && !authorizedRepresentative) {
      toast.error('Confirm that you are authorized to purchase for this business.');
      return;
    }

    try {
      if (shippingAddress && saveNewAddress) {
        const saved = await api.post<Address>('/users/addresses', { ...shippingAddress, type: 'shipping', isDefault: addresses.length === 0 });
        shippingAddressId = saved.data.id;
        shippingAddress = undefined;
      }
      // Create order
      const orderRes = await api.post<{
        orderId: string;
        orderNumber: string;
        razorpayOrderId: string;
        amount: number;
        mockPayment: boolean;
      }>('/orders', {
        items: cartItems.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        customerEmail: trimmedEmail,
        shippingAddressId,
        shippingAddress: shippingAddress ? shippingAddress : undefined,
        couponCode: appliedCoupon || undefined,
        purchaseType,
        businessProfileId: purchaseType === 'company' ? selectedBusinessId : undefined,
        authorizedRepresentative: purchaseType === 'company' ? true : undefined,
        purchaseOrderReference: purchaseType === 'company' && purchaseOrderReference.trim() ? purchaseOrderReference.trim() : undefined,
        taxScenario: 'ordinary_goods_movement',
      });

      const { razorpayOrderId, amount, orderId, orderNumber, mockPayment } = orderRes.data;

      // Mock checkout is available only when the server explicitly enables it outside production.
      if (mockPayment) {
        toast.info('Simulating payment (development test mode)...');
        try {
          await api.post('/payments/verify', {
            razorpay_order_id: razorpayOrderId,
            razorpay_payment_id: `mock_payment_${Date.now()}`,
            razorpay_signature: 'mock_signature',
          });
          clearCart();
          if (!user.email) setUser({ ...user, email: trimmedEmail });
          toast.success('Order placed successfully! 🎉');
          navigate(`/order-success/${orderId}`);
          return;
        } catch (verifyErr: any) {
          toast.error(verifyErr?.message || 'Payment verification failed.');
          return;
        }
      }

      // Load Razorpay
      const loaded = await loadRazorpay();
      if (!loaded) { toast.error('Failed to load payment gateway. Please try again.'); return; }

      const options = {
        key: RAZORPAY_KEY,
        amount,
        currency: 'INR',
        name: 'Prem Electronics',
        description: `Order ${orderNumber}`,
        order_id: razorpayOrderId,
        prefill: {
          name: user.name,
          email: trimmedEmail,
          contact: user.phone ?? '',
        },
        theme: { color: '#3b82f6' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            if (!user.email) setUser({ ...user, email: trimmedEmail });
            toast.success('Payment successful! 🎉');
            navigate(`/order-success/${orderId}`);
          } catch (err: any) {
            toast.error(err?.message || 'Payment verification failed.');
          }
        },
        modal: {
          ondismiss: () => toast.info('Payment cancelled.'),
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create order. Please try again.');
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <h1 className="text-3xl font-black font-['Outfit'] mb-4">Your cart is empty</h1>
        <button onClick={() => navigate('/shop')} className="px-6 py-3 gradient-primary text-white rounded-xl font-semibold">
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-black font-['Outfit'] mb-8">Checkout</h1>

      {isPaymentLimitExceeded && (
        <div
          role="alert"
          id="payment-limit-exceeded-banner"
          className="mb-8 rounded-2xl border border-red-500/40 bg-red-500/10 p-5 sm:p-6 text-foreground shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-red-500/20 text-red-500 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold font-['Outfit'] text-red-500">
                  Payment Limit Exceeded
                </h2>
                <span className="px-2.5 py-1 rounded-full bg-red-500/20 text-red-500 text-xs font-bold">
                  Max Limit: {formatPrice(maxPaymentLimit)}
                </span>
              </div>
              <p className="text-sm text-foreground/90 leading-relaxed">
                The total checkout amount for this order is{' '}
                <strong className="text-red-500 font-bold">
                  {formatPrice(effectiveTotal)}
                </strong>
                , which exceeds our maximum single-order payment limit of{' '}
                <strong className="text-foreground">₹5,00,000 (₹5 Lakhs)</strong>{' '}
                by <strong className="text-red-500">{formatPrice(excessAmount)}</strong>.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                <div className="rounded-xl bg-background/80 border border-border px-3 py-2">
                  <span className="text-muted-foreground block">Items</span>
                  <span className="font-semibold text-foreground">
                    {cartItems.length} product{cartItems.length === 1 ? '' : 's'} ({totalUnits} unit{totalUnits === 1 ? '' : 's'})
                  </span>
                </div>
                <div className="rounded-xl bg-background/80 border border-border px-3 py-2">
                  <span className="text-muted-foreground block">Order Total</span>
                  <span className="font-bold text-red-500">{formatPrice(effectiveTotal)}</span>
                </div>
                <div className="rounded-xl bg-background/80 border border-border px-3 py-2">
                  <span className="text-muted-foreground block">Max Allowed</span>
                  <span className="font-semibold text-foreground">{formatPrice(maxPaymentLimit)}</span>
                </div>
                <div className="rounded-xl bg-background/80 border border-border px-3 py-2">
                  <span className="text-muted-foreground block">Over Limit By</span>
                  <span className="font-bold text-red-500">+{formatPrice(excessAmount)}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Adjust Cart Quantities
                </button>
                <Link
                  to="/terms"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View Payment Policy in Terms &amp; Conditions →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-8">
        {/* Left: Invoice Email, Address & Coupon */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-bold font-['Outfit'] mb-1 flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" /> Invoice &amp; Order Email
            </h2>
            <p className="text-xs text-muted-foreground mb-4">
              Your GST tax invoice PDF and order confirmation will be sent to this email address.
            </p>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5" htmlFor="checkout-invoice-email">
              Email address <span className="text-red-500">*</span>
            </label>
            <input
              id="checkout-invoice-email"
              type="email"
              required
              autoComplete="email"
              value={invoiceEmail}
              onChange={(event) => setInvoiceEmail(event.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-bold font-['Outfit'] mb-4">Purchase type</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <button type="button" onClick={() => setPurchaseType('personal')} className={clsx('text-left p-4 rounded-xl border', purchaseType === 'personal' ? 'border-primary bg-primary/5' : 'border-border')}><span className="font-semibold block">Personal purchase</span><span className="text-xs text-muted-foreground">No GSTIN required</span></button>
              <button type="button" onClick={() => setPurchaseType('company')} className={clsx('text-left p-4 rounded-xl border', purchaseType === 'company' ? 'border-primary bg-primary/5' : 'border-border')}><span className="font-semibold flex items-center gap-2"><Building2 className="w-4 h-4" /> Company purchase</span><span className="text-xs text-muted-foreground">Invoice using business GST details</span></button>
            </div>
            {purchaseType === 'company' && <div className="mt-4 space-y-3">
              {businesses.map((business) => <label key={business.id} className={clsx('block p-4 rounded-xl border cursor-pointer', selectedBusinessId === business.id ? 'border-primary bg-primary/5' : 'border-border')}>
                <div className="flex gap-3"><input type="radio" name="business" checked={selectedBusinessId === business.id} onChange={() => setSelectedBusinessId(business.id)} /><div><p className="font-semibold text-sm">{business.nickname || business.tradeName || business.legalName}</p><p className="text-xs text-muted-foreground">{business.legalName} · <span className="font-mono">{business.gstin}</span></p><p className="text-xs text-muted-foreground mt-1">Bill to: {business.billingAddress.city}, {business.billingAddress.state} – {business.billingAddress.pincode}</p></div></div>
              </label>)}
              <button type="button" onClick={() => setShowBusinessForm((value) => !value)} className="text-sm text-primary font-medium">+ Add another GST business profile</button>
              {showBusinessForm && <div className="rounded-xl border border-border p-4"><BusinessProfileForm onSaved={(profile) => { setSelectedBusinessId(profile.id); setShowBusinessForm(false); }} /></div>}
              <input value={purchaseOrderReference} onChange={(e) => setPurchaseOrderReference(e.target.value)} placeholder="Purchase order / reference (optional)" className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-sm" />
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={authorizedRepresentative} onChange={(e) => setAuthorizedRepresentative(e.target.checked)} className="mt-1" /><span>I confirm the business and billing details and acknowledge that I am authorized to purchase on its behalf.</span></label>
              <p className="text-xs text-muted-foreground">Registered identity, invoice billing address, and delivery address remain separate. This flow supports ordinary domestic goods movement only.</p>
            </div>}
          </div>

          {/* Shipping Address */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-bold font-['Outfit'] mb-4">Shipping Address</h2>

            {addresses.length > 0 && (
              <div className="space-y-3 mb-4">
                {addresses.map((addr) => (
                  <label key={addr.id}
                    className={clsx('flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors',
                      selectedAddressId === addr.id && !useNewAddress
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50')}>
                    <input type="radio" name="address" value={addr.id}
                      checked={selectedAddressId === addr.id && !useNewAddress}
                      onChange={() => { setSelectedAddressId(addr.id); setUseNewAddress(false); }}
                      className="mt-1 accent-blue-500" />
                    <div>
                      <p className="font-medium text-sm">{addr.fullName} <span className="text-xs text-muted-foreground ml-2">{addr.phone}</span></p>
                      <p className="text-sm text-muted-foreground">{addr.street}, {addr.city}, {addr.state} - {addr.pincode}</p>
                      {addr.isDefault && <span className="text-xs text-green-400 font-medium">Default</span>}
                    </div>
                  </label>
                ))}
                <button onClick={() => { setUseNewAddress(true); setSelectedAddressId(''); }}
                  className={clsx('w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors',
                    useNewAddress ? 'border-primary bg-primary/5 text-primary' : 'border-dashed border-border text-muted-foreground hover:border-primary/50')}>
                  + Add a new address
                </button>
              </div>
            )}

            {(useNewAddress || addresses.length === 0) && (
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Full Name</label>
                  <input
                    type="text"
                    value={newAddress.fullName}
                    onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="flex items-center justify-between text-xs font-medium text-muted-foreground mb-1">
                    <span>PIN Code</span>
                    {pinLoading && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                        <Loader2 className="w-3 h-3 animate-spin" /> Looking up…
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit Indian PIN (e.g. 390001)"
                    value={newAddress.pincode}
                    onChange={(e) =>
                      setNewAddress({
                        ...newAddress,
                        pincode: e.target.value.replace(/\D/g, '').slice(0, 6),
                      })
                    }
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  {resolvedPin && !pinLoading && (
                    <p className="mt-1 text-[11px] text-emerald-500">
                      Auto-filled: {resolvedPin.city}, {resolvedPin.district}, {resolvedPin.state}
                    </p>
                  )}
                  {pinError && !pinLoading && (
                    <p className="mt-1 text-[11px] text-amber-500">{pinError}</p>
                  )}
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">City</label>
                  <input
                    type="text"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">District</label>
                  <input
                    type="text"
                    placeholder="Auto-filled from PIN"
                    value={newAddress.district}
                    onChange={(e) => setNewAddress({ ...newAddress, district: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">State</label>
                  <input
                    type="text"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    House No., Building Name, Street &amp; Area
                  </label>
                  <input
                    type="text"
                    placeholder="House/Flat No., Building, Street, Locality / Area"
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <label className="col-span-2 flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={saveNewAddress} onChange={(event) => setSaveNewAddress(event.target.checked)} /> Save this address to my account</label>
              </div>
            )}
          </div>

          {/* Coupon */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-bold font-['Outfit'] mb-4 flex items-center gap-2">
              <Tag className="w-4 h-4 text-primary" /> Apply Coupon
            </h2>
            <div className="flex gap-3">
              <input type="text" value={couponCode} onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Enter coupon code"
                className="flex-1 px-4 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <button onClick={handleApplyCoupon} disabled={!couponCode}
                className="px-4 py-2.5 gradient-primary text-white rounded-xl text-sm font-semibold disabled:opacity-50 hover:opacity-90 transition-all">
                Apply
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Try: <span className="font-mono text-primary">WELCOME10</span> · <span className="font-mono text-primary">FLAT500</span> · <span className="font-mono text-primary">PREM20</span></p>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-2">
          <div className="sticky top-24 bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-bold font-['Outfit'] mb-4">Order Summary</h2>

            <div className="space-y-3 mb-4">
              {cartItems.map((item) => {
                const variantLabel = resolveItemVariantLabel(item);
                return (
                  <div key={item.variantId ?? item.productId} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      {item.image && <img src={item.image} alt={item.title} className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground line-clamp-1">{item.title}</p>
                      {variantLabel && (
                        <p className="mt-0.5 inline-flex items-center px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-semibold">
                          {variantLabel}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold">
                      {formatPrice(Number(item.salePrice ?? item.price) * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
              <strong className="font-semibold text-primary">Prices Inclusive of 18% GST:</strong>{' '}
              <span className="text-muted-foreground">
                All listed product prices already include 18% GST. No extra GST is added at checkout.
              </span>
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              {cart ? (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal (Incl. 18% GST)</span>
                    <span>{formatPrice(cart.subtotal)}</span>
                  </div>
                  {cart.discount > 0 && <div className="flex justify-between text-sm text-green-400"><span>Discount</span><span>-{formatPrice(cart.discount)}</span></div>}
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> Shipping</span><span>{cart.shipping === 0 ? <span className="text-green-400">FREE</span> : formatPrice(cart.shipping)}</span></div>
                  <div className="mt-2 rounded-xl border border-border/80 bg-muted/30 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-foreground">GST Breakdown (Included)</span>
                      <span className="text-[11px] font-medium text-primary">
                        {!activeShippingState
                          ? 'Awaiting delivery state'
                          : cart.taxBreakdown.jurisdiction === 'intra_state'
                            ? 'Gujarat · CGST + SGST'
                            : `${activeShippingState} · IGST`}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Taxable Value</span>
                      <span>{formatPrice(cart.taxBreakdown.taxableMinor / 100)}</span>
                    </div>
                    {cart.taxBreakdown.jurisdiction === 'intra_state' ? (
                      <>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>CGST (9%)</span>
                          <span>{formatPrice(cart.taxBreakdown.cgstMinor / 100)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>SGST (9%)</span>
                          <span>{formatPrice(cart.taxBreakdown.sgstMinor / 100)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>IGST (18%)</span>
                        <span>{formatPrice(cart.taxBreakdown.igstMinor / 100)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs font-semibold text-foreground pt-1 border-t border-border/60">
                      <span>Total GST Included</span>
                      <span>{formatPrice(cart.tax)}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-baseline text-base font-bold pt-2 border-t border-border mt-2">
                    <div>
                      <span>Final Payable Total</span>
                      <p className="text-[11px] font-normal text-muted-foreground">
                        Includes {formatPrice(cart.tax)} GST (no duplicate tax)
                      </p>
                    </div>
                    <span className="gradient-text text-lg">{formatPrice(cart.total)}</span>
                  </div>
                </>
              ) : (
                <button
                  onClick={() =>
                    validateMutation.mutate({
                      code: appliedCoupon || undefined,
                      state: activeShippingState || undefined,
                    })
                  }
                  className="w-full py-2 text-sm text-primary border border-primary/30 rounded-lg hover:bg-primary/10 transition-colors">
                  {validateMutation.isPending ? 'Calculating...' : 'Calculate Total'}
                </button>
              )}
            </div>

            {isPaymentLimitExceeded && (
              <div
                id="payment-limit-exceeded-summary"
                className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs space-y-2"
              >
                <div className="flex items-center gap-2 text-red-500 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Payment Limit Exceeded</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Online checkout is capped at <strong className="text-foreground">₹5,00,000 (₹5 Lakhs)</strong> per order.
                  Please reduce quantities or split this order into separate purchases.
                </p>
                <div className="pt-1 border-t border-red-500/20 space-y-1 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Order Summary ({cartItems.length} item{cartItems.length === 1 ? '' : 's'}, {totalUnits} qty)</span>
                    <span className="font-semibold text-foreground">{formatPrice(cart?.subtotal ?? estimatedSubtotal)}</span>
                  </div>
                  {cart && cart.discount > 0 && (
                    <div className="flex justify-between text-emerald-500">
                      <span>Discount</span>
                      <span>-{formatPrice(cart.discount)}</span>
                    </div>
                  )}
                  {cart && (
                    <div className="flex justify-between">
                      <span>Taxes &amp; Shipping</span>
                      <span>{formatPrice(cart.tax + cart.shipping)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-red-500 pt-1">
                    <span>Total Amount</span>
                    <span>{formatPrice(effectiveTotal)}</span>
                  </div>
                  <div className="flex justify-between text-foreground">
                    <span>Maximum Payment Limit</span>
                    <span className="font-semibold">{formatPrice(maxPaymentLimit)}</span>
                  </div>
                </div>
              </div>
            )}

            <motion.button
              id="pay-now-btn"
              whileHover={isPaymentLimitExceeded ? undefined : { scale: 1.02 }}
              whileTap={isPaymentLimitExceeded ? undefined : { scale: 0.98 }}
              disabled={isPaymentLimitExceeded || validateMutation.isPending}
              onClick={handleCheckout}
              className={clsx(
                'w-full mt-4 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all',
                isPaymentLimitExceeded
                  ? 'bg-muted text-muted-foreground border border-border cursor-not-allowed opacity-75'
                  : 'gradient-primary text-white hover:opacity-90 shadow-lg shadow-blue-500/20 disabled:opacity-60 cursor-pointer',
              )}
            >
              {isPaymentLimitExceeded ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  Payment Limit Exceeded (Max ₹5 Lakhs)
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  {purchaseType === 'company' ? 'Pay for Company Order' : 'Pay Securely with Razorpay'}
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </motion.button>

            <p className="text-xs text-muted-foreground text-center mt-3 flex items-center justify-center gap-1">
              <Shield className="w-3 h-3" /> 256-bit SSL encrypted • RBI compliant
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
