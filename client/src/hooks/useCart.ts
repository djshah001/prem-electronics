import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartItemsAtom, cartDrawerOpenAtom } from '../store/cartAtom';
import { userAtom } from '../store/userAtom';
import { api } from '../api/axiosClient';
import type { ApiResponse, CartItem, Product } from '../types';
import { toast } from 'sonner';

type CartProduct = Pick<Product, 'id' | 'title' | 'images' | 'price' | 'salePrice' | 'stock' | 'isActive' | 'slug'>;

export const useCart = () => {
  const [guestItems, setGuestItems] = useAtom(cartItemsAtom);
  const user = useAtomValue(userAtom);
  const setCartOpen = useSetAtom(cartDrawerOpenAtom);
  const queryClient = useQueryClient();

  const { data: serverCartResponse } = useQuery({
    queryKey: ['cart'],
    queryFn: () => api.get<CartItem[]>('/cart'),
    enabled: Boolean(user),
    staleTime: 15_000,
  });

  const updateCachedCart = (response: ApiResponse<CartItem[]>) => {
    queryClient.setQueryData(['cart'], response);
  };

  const addMutation = useMutation({
    mutationFn: ({ productId, variantId, quantity }: { productId: string; variantId?: string; quantity: number }) =>
      api.post<CartItem[]>('/cart/items', { productId, variantId, quantity }),
    onSuccess: updateCachedCart,
    onError: (error: { message?: string }) => toast.error(error.message ?? 'Could not update your cart.'),
  });

  const quantityMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      api.patch<CartItem[]>(`/cart/items/${productId}`, { quantity }),
    onSuccess: updateCachedCart,
    onError: (error: { message?: string }) => toast.error(error.message ?? 'Could not update the quantity.'),
  });

  const removeMutation = useMutation({
    mutationFn: (productId: string) => api.delete<CartItem[]>(`/cart/items/${productId}`),
    onSuccess: updateCachedCart,
    onError: (error: { message?: string }) => toast.error(error.message ?? 'Could not remove the item.'),
  });

  const clearMutation = useMutation({
    mutationFn: () => api.delete<void>('/cart'),
    onSuccess: () => queryClient.setQueryData(['cart'], { success: true, message: '', data: [] }),
  });

  const cartItems = user ? (serverCartResponse?.data ?? []) : guestItems;

  const matchesIdentifier = (item: CartItem, identifier: string) =>
    item.variantId === identifier || item.productId === identifier;

  const addToCart = (
    product: CartProduct,
    quantity = 1,
    variant?: {
      id: string;
      price: string;
      salePrice?: string | null;
      stockQuantity: number;
      sku: string;
      optionCombinationKey?: string;
      image?: string | null;
      variantLabel?: string | null;
      variantOptions?: Array<{ name: string; value: string }>;
    }
  ) => {
    const isAvailable = variant ? (variant.stockQuantity > 0) : (product.isActive && product.stock > 0);
    const availableStock = variant ? variant.stockQuantity : product.stock;

    if (!isAvailable || availableStock <= 0) {
      toast.error('This product is not available.');
      return;
    }
    if (quantity > availableStock) {
      toast.error(`Only ${availableStock} units available.`);
      return;
    }

    const displaySuffix = variant?.variantLabel ? ` (${variant.variantLabel})` : '';

    if (!user) {
      const targetKey = variant?.id ?? product.id;
      const existing = guestItems.find((item) => (item.variantId ?? item.productId) === targetKey);
      const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, availableStock, 99);
      if (existing && nextQuantity === existing.quantity && existing.quantity >= availableStock) {
        toast.error(`Only ${availableStock} units available.`);
        return;
      }

      setGuestItems((prev) => {
        const current = prev.find((item) => (item.variantId ?? item.productId) === targetKey);
        if (current) {
          return prev.map((item) =>
            (item.variantId ?? item.productId) === targetKey
              ? {
                  ...item,
                  quantity: Math.min(item.quantity + quantity, availableStock, 99),
                  stock: availableStock,
                  sku: variant?.sku ?? item.sku,
                  optionCombinationKey: variant?.optionCombinationKey ?? item.optionCombinationKey,
                  variantLabel: variant?.variantLabel ?? item.variantLabel,
                  variantOptions: variant?.variantOptions ?? item.variantOptions,
                }
              : item
          );
        }
        const newItem: CartItem = {
          productId: product.id,
          variantId: variant?.id,
          title: product.title,
          image: variant?.image || product.images?.[0],
          price: variant ? variant.price : product.price,
          salePrice: (variant ? variant.salePrice : product.salePrice) ?? undefined,
          quantity: Math.min(quantity, availableStock, 99),
          slug: product.slug,
          stock: availableStock,
          sku: variant?.sku,
          optionCombinationKey: variant?.optionCombinationKey,
          variantLabel: variant?.variantLabel ?? undefined,
          variantOptions: variant?.variantOptions,
        };
        return [...prev, newItem];
      });

      toast.success(`${product.title}${displaySuffix} added to cart!`, {
        action: { label: 'View Cart', onClick: () => setCartOpen(true) },
      });
      return;
    }

    addMutation.mutate(
      { productId: product.id, variantId: variant?.id, quantity },
      {
        onSuccess: () => {
          toast.success(`${product.title}${displaySuffix} added to cart!`, {
            action: { label: 'View Cart', onClick: () => setCartOpen(true) },
          });
        },
      }
    );
  };

  const removeFromCart = (identifier: string) => {
    if (!user) {
      setGuestItems((prev) => prev.filter((item) => !matchesIdentifier(item, identifier)));
      toast.info('Item removed from cart.');
      return;
    }
    removeMutation.mutate(identifier);
    toast.info('Item removed from cart.');
  };

  const updateQuantity = (identifier: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(identifier);
      return;
    }
    if (!user) {
      const existing = guestItems.find((item) => matchesIdentifier(item, identifier));
      if (existing?.stock !== undefined && quantity > existing.stock) {
        toast.error(`Only ${existing.stock} item(s) are available.`);
        return;
      }
      setGuestItems((prev) =>
        prev.map((item) =>
          matchesIdentifier(item, identifier)
            ? { ...item, quantity: Math.min(quantity, 99) }
            : item
        )
      );
      return;
    }
    quantityMutation.mutate({ productId: identifier, quantity });
  };

  const clearCart = () => {
    if (user) clearMutation.mutate();
    setGuestItems([]);
  };

  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.salePrice ?? item.price) * item.quantity, 0);

  return {
    cartItems,
    itemCount,
    subtotal,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isInCart: (productId: string, variantId?: string) => {
      if (variantId) return cartItems.some((item) => item.variantId === variantId);
      return cartItems.some((item) => item.productId === productId);
    },
    isSyncing: addMutation.isPending || quantityMutation.isPending || removeMutation.isPending || clearMutation.isPending,
  };
};
