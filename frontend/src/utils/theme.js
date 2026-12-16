import { resolveMediaUrl } from './formatters';

export function hexToRgbChannels(hex, fallback = '99 54 199') {
  if (!hex || typeof hex !== 'string') return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if ([r, g, b].some(Number.isNaN)) return fallback;
    return `${r} ${g} ${b}`;
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return fallback;
    return `${r} ${g} ${b}`;
  }
  return fallback;
}

/**
 * Returns true when a HEX color has dark perceptual luminance (< 0.42).
 */
export function isHexDark(hex) {
  if (!hex || typeof hex !== 'string') return false;
  const cleaned = hex.replace('#', '').trim();
  let r;
  let g;
  let b;
  if (cleaned.length === 3) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
  } else if (cleaned.length === 6) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
  } else {
    return false;
  }
  if ([r, g, b].some(Number.isNaN)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.42;
}

export const DEFAULT_THEME = {
  mode: 'light',
  primaryColor: '#E05A2B',
  secondaryColor: '#C2410C',
  accentColor: '#F97316',
  headingColor: '#111827',
  bodyTextColor: '#334155',
  linkColor: '#E05A2B',
  buttonColor: '#E05A2B',
  buttonHoverColor: '#C2410C',
  backgroundColor: '#F8FAFC',
  cardBackground: '#FFFFFF',
  borderColor: '#E2E8F0',
  headerBackground: '#FFFFFF',
  footerBackground: '#111827',
  headingFontFamily: 'Poppins',
  bodyFontFamily: 'Poppins',
  headingFontWeight: '700',
  bodyFontWeight: '400',
  baseFontSize: '16px',
  headingScale: 1,
  buttonStyle: 'rounded',
  borderRadius: '20px',
  containerWidth: '1400px',
};

export function isThemeDark(themeInput = {}) {
  return themeInput?.mode === 'dark' || isHexDark(themeInput?.backgroundColor);
}

export function applyThemeToDocument(themeInput = {}, typographyInput = null, customFonts = []) {
  const theme = { ...DEFAULT_THEME, ...themeInput };
  const root = document.documentElement;
  const darkActive = isThemeDark(theme);

  root.classList.toggle('theme-dark', darkActive);
  root.setAttribute('data-theme', darkActive ? 'dark' : 'light');
  root.style.colorScheme = darkActive ? 'dark' : 'light';

  // Auto-heal contrast tokens if dark background was selected without light text tokens (or vice versa)
  const effectiveBg = darkActive
    ? isHexDark(theme.backgroundColor)
      ? theme.backgroundColor
      : '#0B1120'
    : !isHexDark(theme.backgroundColor)
    ? theme.backgroundColor
    : '#F8FAFC';

  const effectiveCardBg = darkActive
    ? isHexDark(theme.cardBackground)
      ? theme.cardBackground
      : '#111827'
    : !isHexDark(theme.cardBackground)
    ? theme.cardBackground
    : '#FFFFFF';

  const effectiveHeading = darkActive
    ? isHexDark(theme.headingColor)
      ? '#F8FAFC'
      : theme.headingColor || '#F8FAFC'
    : !isHexDark(theme.headingColor)
    ? '#0F172A'
    : theme.headingColor || '#0F172A';

  const effectiveBodyText = darkActive
    ? isHexDark(theme.bodyTextColor)
      ? '#CBD5E1'
      : theme.bodyTextColor || '#CBD5E1'
    : !isHexDark(theme.bodyTextColor)
    ? '#334155'
    : theme.bodyTextColor || '#334155';

  const effectiveBorder = darkActive
    ? isHexDark(theme.borderColor)
      ? theme.borderColor
      : '#1E293B'
    : !isHexDark(theme.borderColor)
    ? theme.borderColor
    : '#E2E8F0';

  const effectiveHeaderBg = darkActive
    ? isHexDark(theme.headerBackground)
      ? theme.headerBackground
      : '#0F172A'
    : !isHexDark(theme.headerBackground)
    ? theme.headerBackground
    : '#FFFFFF';

  root.style.setProperty('--color-primary', theme.primaryColor);
  root.style.setProperty('--color-primary-rgb', hexToRgbChannels(theme.primaryColor, '224 90 43'));

  root.style.setProperty('--color-secondary', theme.secondaryColor);
  root.style.setProperty(
    '--color-secondary-rgb',
    hexToRgbChannels(theme.secondaryColor, '194 65 12')
  );

  root.style.setProperty('--color-accent', theme.accentColor);
  root.style.setProperty('--color-accent-rgb', hexToRgbChannels(theme.accentColor, '249 115 22'));

  root.style.setProperty('--color-bg-light', effectiveBg);
  root.style.setProperty('--color-card-bg', effectiveCardBg);
  root.style.setProperty('--color-section-alt', darkActive ? '#0E1629' : '#FFFFFF');
  root.style.setProperty('--color-header-bg', effectiveHeaderBg);
  root.style.setProperty('--color-heading', effectiveHeading);
  root.style.setProperty('--color-body-text', effectiveBodyText);
  root.style.setProperty('--color-border', effectiveBorder);
  root.style.setProperty('--color-btn-bg', theme.buttonColor || theme.primaryColor);
  root.style.setProperty('--color-btn-hover', theme.buttonHoverColor || theme.secondaryColor);

  const headingFont = typographyInput?.headingFontFamily || theme.headingFontFamily || 'Poppins';
  const bodyFont = typographyInput?.bodyFontFamily || theme.bodyFontFamily || 'Poppins';

  root.style.setProperty('--font-heading', `'${headingFont}', 'Poppins', sans-serif`);
  root.style.setProperty('--font-body', `'${bodyFont}', 'Poppins', sans-serif`);
  root.style.setProperty('--font-heading-weight', String(theme.headingFontWeight || '700'));
  root.style.setProperty('--font-body-weight', String(theme.bodyFontWeight || '400'));

  const baseSize =
    typographyInput?.baseFontSize ||
    (typeof theme.baseFontSize === 'number'
      ? `${theme.baseFontSize}px`
      : theme.baseFontSize || '16px');
  root.style.setProperty('--font-size-base', baseSize);

  const cardRadius =
    typeof theme.borderRadius === 'number'
      ? `${theme.borderRadius}px`
      : theme.borderRadius || '20px';
  root.style.setProperty('--radius-card', cardRadius);

  let btnRadius = '14px';
  if (theme.buttonStyle === 'pill') btnRadius = '9999px';
  else if (theme.buttonStyle === 'sharp') btnRadius = '6px';
  root.style.setProperty('--radius-btn', btnRadius);

  const containerW =
    typeof theme.containerWidth === 'number'
      ? `${theme.containerWidth}px`
      : theme.containerWidth || '1400px';
  root.style.setProperty('--container-max-width', containerW);

  let styleTag = document.getElementById('edupro-dynamic-typography');
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'edupro-dynamic-typography';
    document.head.appendChild(styleTag);
  }

  let css = '';
  if (Array.isArray(customFonts)) {
    customFonts.forEach((cf) => {
      if (cf.name && cf.url) {
        css += `@font-face { font-family: '${cf.name}'; src: url('${resolveMediaUrl(
          cf.url
        )}') format('${cf.format || 'woff2'}'); font-display: swap; }\n`;
      }
    });
  }

  if (typographyInput?.elements) {
    const els = typographyInput.elements;
    const selectorMap = {
      body: 'body',
      courseTitle: '.course-card-title',
      productPrice: '.course-product-price',
    };
    Object.entries(selectorMap).forEach(([key, sel]) => {
      const rule = els[key];
      if (rule?.fontFamily) {
        const safeRuleColor =
          rule.color && !(darkActive && isHexDark(rule.color)) ? `color: ${rule.color};` : '';
        css += `${sel} { font-family: '${rule.fontFamily}', 'Poppins', sans-serif; ${safeRuleColor} }\n`;
      }
    });
  }

  styleTag.textContent = css;
}
