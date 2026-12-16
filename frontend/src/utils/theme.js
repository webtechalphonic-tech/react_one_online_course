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

export const DEFAULT_THEME = {
  mode: 'light',
  primaryColor: '#6336C7',
  secondaryColor: '#302C83',
  accentColor: '#8B5CF6',
  headingColor: '#101828',
  bodyTextColor: '#344054',
  linkColor: '#6336C7',
  buttonColor: '#6336C7',
  buttonHoverColor: '#4E28A3',
  backgroundColor: '#F7F8FC',
  cardBackground: '#FFFFFF',
  borderColor: '#E2E8F0',
  headerBackground: '#FFFFFF',
  footerBackground: '#101828',
  headingFontFamily: 'Poppins',
  bodyFontFamily: 'Poppins',
  headingFontWeight: '700',
  bodyFontWeight: '400',
  baseFontSize: '16px',
  headingScale: 1,
  buttonStyle: 'rounded',
  borderRadius: '18px',
  containerWidth: '1280px',
};

export function applyThemeToDocument(themeInput = {}, typographyInput = null, customFonts = []) {
  const theme = { ...DEFAULT_THEME, ...themeInput };
  const root = document.documentElement;

  root.style.setProperty('--color-primary', theme.primaryColor);
  root.style.setProperty('--color-primary-rgb', hexToRgbChannels(theme.primaryColor, '99 54 199'));

  root.style.setProperty('--color-secondary', theme.secondaryColor);
  root.style.setProperty('--color-secondary-rgb', hexToRgbChannels(theme.secondaryColor, '48 44 131'));

  root.style.setProperty('--color-accent', theme.accentColor);
  root.style.setProperty('--color-accent-rgb', hexToRgbChannels(theme.accentColor, '139 92 246'));

  root.style.setProperty('--color-bg-light', theme.backgroundColor || '#F7F8FC');
  root.style.setProperty('--color-card-bg', theme.cardBackground || '#FFFFFF');
  root.style.setProperty('--color-heading', theme.headingColor || '#101828');
  root.style.setProperty('--color-body-text', theme.bodyTextColor || '#344054');
  root.style.setProperty('--color-border', theme.borderColor || '#E2E8F0');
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
    (typeof theme.baseFontSize === 'number' ? `${theme.baseFontSize}px` : theme.baseFontSize || '16px');
  root.style.setProperty('--font-size-base', baseSize);

  const cardRadius =
    typeof theme.borderRadius === 'number' ? `${theme.borderRadius}px` : theme.borderRadius || '18px';
  root.style.setProperty('--radius-card', cardRadius);

  let btnRadius = '12px';
  if (theme.buttonStyle === 'pill') btnRadius = '9999px';
  else if (theme.buttonStyle === 'sharp') btnRadius = '6px';
  root.style.setProperty('--radius-btn', btnRadius);

  const containerW =
    typeof theme.containerWidth === 'number'
      ? `${theme.containerWidth}px`
      : theme.containerWidth || '1280px';
  root.style.setProperty('--container-max-width', containerW);

  // Inject custom uploaded @font-face + responsive element typography overrides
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
        css += `@font-face { font-family: '${cf.name}'; src: url('${resolveMediaUrl(cf.url)}') format('${cf.format || 'woff2'}'); font-display: swap; }\n`;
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
        css += `${sel} { font-family: '${rule.fontFamily}', 'Poppins', sans-serif; ${
          rule.color ? `color: ${rule.color};` : ''
        } }\n`;
      }
    });
  }

  styleTag.textContent = css;
}
