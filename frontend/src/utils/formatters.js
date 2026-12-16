const BACKEND_ORIGIN = import.meta.env.VITE_BACKEND_ORIGIN || 'http://localhost:5000';

export function formatCurrency(amount, currencySymbol = '₹') {
  const num = Number(amount || 0);
  if (num === 0) return 'Free';
  return `${currencySymbol}${num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

export function calculateDiscountPercent(originalPrice, sellingPrice) {
  const orig = Number(originalPrice || 0);
  const sell = Number(sellingPrice || 0);
  if (!orig || orig <= sell) return 0;
  return Math.round(((orig - sell) / orig) * 100);
}

export function formatDate(dateInput, options = {}) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads')) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

export function getDaysRemaining(expiryDate) {
  if (!expiryDate) return null; // Lifetime
  const diff = new Date(expiryDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
