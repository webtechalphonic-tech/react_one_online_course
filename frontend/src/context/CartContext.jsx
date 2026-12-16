import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'edupro_guest_cart_v1';
const SAVED_COUPON_KEY = 'edupro_applied_coupon_v1';

export function CartProvider({ children }) {
  const { isAuthenticated, hasActiveAccess } = useAuth();
  const { settings } = useTheme();
  const toast = useToast();

  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = localStorage.getItem(SAVED_COUPON_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [cartLoading, setCartLoading] = useState(false);

  // Sync guest cart to localStorage when not authenticated
  useEffect(() => {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (appliedCoupon) {
      localStorage.setItem(SAVED_COUPON_KEY, JSON.stringify(appliedCoupon));
    } else {
      localStorage.removeItem(SAVED_COUPON_KEY);
    }
  }, [appliedCoupon]);

  // Sync guest items with server cart upon login
  const syncCartWithServer = useCallback(async () => {
    if (!isAuthenticated) return;
    setCartLoading(true);
    try {
      let localItems = [];
      try {
        localItems = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
      } catch {
        localItems = [];
      }

      if (localItems.length > 0) {
        const courseIds = localItems.map((c) => c._id);
        const { data } = await api.post('/cart/sync', { courseIds });
        if (data?.data?.items) {
          setItems(data.data.items);
        }
      } else {
        const { data } = await api.get('/cart');
        if (data?.data?.items) {
          setItems(data.data.items);
        }
      }
    } catch {
      // Keep local items if offline
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      syncCartWithServer();
    }
  }, [isAuthenticated, syncCartWithServer]);

  const isInCart = useCallback(
    (courseId) => items.some((item) => String(item._id) === String(courseId)),
    [items]
  );

  const addToCart = useCallback(
    async (course, { silent = false } = {}) => {
      if (!course || !course._id) return false;

      if (!settings.allowRepurchase && hasActiveAccess(course._id)) {
        if (!silent) toast.info('You already have active access to this course in your Dashboard!');
        return false;
      }

      if (isInCart(course._id)) {
        if (!silent) toast.info('Course is already in your cart.');
        return true;
      }

      const normalizedCourse = {
        _id: course._id,
        title: course.title,
        slug: course.slug,
        thumbnail: course.thumbnail || course.featuredImage,
        originalPrice: Number(course.originalPrice || course.sellingPrice || 0),
        sellingPrice: Number(course.sellingPrice ?? course.originalPrice ?? 0),
        duration: course.duration,
        level: course.level,
        category: course.category?.name || course.categoryName || 'Course',
        instructorName: course.instructor?.name || course.instructorName || 'EduPro Faculty',
      };

      if (isAuthenticated) {
        try {
          const { data } = await api.post('/cart/add', { courseId: course._id });
          if (data?.data?.items) {
            setItems(data.data.items);
          } else {
            setItems((prev) => [...prev, normalizedCourse]);
          }
        } catch (err) {
          if (!silent) toast.error(err.friendlyMessage || 'Could not add course to cart');
          return false;
        }
      } else {
        setItems((prev) => [...prev, normalizedCourse]);
      }

      if (!silent) toast.success(`Added "${course.title}" to cart`);
      return true;
    },
    [hasActiveAccess, isAuthenticated, isInCart, settings.allowRepurchase, toast]
  );

  const removeFromCart = useCallback(
    async (courseId) => {
      if (isAuthenticated) {
        try {
          const { data } = await api.delete(`/cart/remove/${courseId}`);
          if (data?.data?.items) {
            setItems(data.data.items);
          } else {
            setItems((prev) => prev.filter((c) => String(c._id) !== String(courseId)));
          }
        } catch (err) {
          toast.error(err.friendlyMessage || 'Could not remove item');
          return;
        }
      } else {
        setItems((prev) => prev.filter((c) => String(c._id) !== String(courseId)));
      }
      toast.info('Removed course from cart');
    },
    [isAuthenticated, toast]
  );

  const clearCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        await api.delete('/cart/clear');
      } catch {
        // ignore
      }
    }
    setItems([]);
    setAppliedCoupon(null);
    localStorage.removeItem(GUEST_CART_KEY);
    localStorage.removeItem(SAVED_COUPON_KEY);
  }, [isAuthenticated]);

  const validateCoupon = useCallback(
    async (code, customCourseIds = null) => {
      const cleanCode = (code || '').trim().toUpperCase();
      if (!cleanCode) {
        toast.error('Please enter a coupon code');
        return null;
      }
      const courseIds = customCourseIds || items.map((c) => c._id);
      if (courseIds.length === 0) {
        toast.error('Add at least one course to apply a coupon');
        return null;
      }
      try {
        const { data } = await api.post('/coupons/validate', {
          code: cleanCode,
          courseIds,
        });
        const couponResult = data.data;
        setAppliedCoupon(couponResult);
        toast.success(`Coupon ${couponResult.code} applied! You saved ₹${couponResult.discountAmount}`);
        return couponResult;
      } catch (err) {
        setAppliedCoupon(null);
        toast.error(err.friendlyMessage || 'Invalid or expired coupon code');
        return null;
      }
    },
    [items, toast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    toast.info('Coupon removed');
  }, [toast]);

  // Re-validate coupon automatically whenever cart items change
  useEffect(() => {
    if (!appliedCoupon || items.length === 0) {
      if (items.length === 0 && appliedCoupon) setAppliedCoupon(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.post('/coupons/validate', {
          code: appliedCoupon.code,
          courseIds: items.map((c) => c._id),
        });
        if (!cancelled && data?.data) {
          setAppliedCoupon(data.data);
        }
      } catch {
        if (!cancelled) setAppliedCoupon(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => {
    const originalSubtotal = items.reduce((sum, item) => sum + Number(item.originalPrice || item.sellingPrice || 0), 0);
    const sellingSubtotal = items.reduce((sum, item) => sum + Number(item.sellingPrice ?? item.originalPrice ?? 0), 0);
    const courseSavings = Math.max(0, originalSubtotal - sellingSubtotal);
    const couponDiscount = appliedCoupon ? Math.min(sellingSubtotal, Number(appliedCoupon.discountAmount || 0)) : 0;
    const taxableAmount = Math.max(0, sellingSubtotal - couponDiscount);
    const taxRate = Number(settings.taxPercentage || 0);
    const taxAmount = taxRate > 0 ? Math.round((taxableAmount * taxRate) / 100) : 0;
    const finalTotal = Math.max(0, taxableAmount + taxAmount);

    return {
      originalSubtotal,
      sellingSubtotal,
      courseSavings,
      couponDiscount,
      taxRate,
      taxAmount,
      finalTotal,
    };
  }, [items, appliedCoupon, settings.taxPercentage]);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount: items.length,
        cartLoading,
        appliedCoupon,
        totals,
        isInCart,
        addToCart,
        removeFromCart,
        clearCart,
        validateCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
