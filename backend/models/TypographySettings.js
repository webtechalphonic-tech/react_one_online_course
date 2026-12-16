const mongoose = require('mongoose');

function makeElementTypographyDefault({
  fontFamily = 'Poppins',
  fontSize = '16px',
  tabletFontSize = '',
  mobileFontSize = '',
  fontWeight = '400',
  lineHeight = '1.6',
  letterSpacing = '0px',
  textTransform = 'none',
  textDecoration = 'none',
  textAlign = 'left',
  color = '',
}) {
  return {
    fontFamily: { type: String, default: fontFamily },
    fontSize: { type: String, default: fontSize },
    tabletFontSize: { type: String, default: tabletFontSize || fontSize },
    mobileFontSize: { type: String, default: mobileFontSize || fontSize },
    fontWeight: { type: String, default: fontWeight },
    lineHeight: { type: String, default: lineHeight },
    letterSpacing: { type: String, default: letterSpacing },
    textTransform: { type: String, default: textTransform },
    textDecoration: { type: String, default: textDecoration },
    textAlign: { type: String, default: textAlign },
    color: { type: String, default: color },
  };
}

const typographyBlockSubSchema = new mongoose.Schema(
  {
    headingFontFamily: { type: String, default: 'Poppins' },
    bodyFontFamily: { type: String, default: 'Poppins' },
    baseFontSize: { type: String, default: '16px' },
    elements: {
      h1: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '48px', tabletFontSize: '38px', mobileFontSize: '30px', fontWeight: '800', lineHeight: '1.15', letterSpacing: '-0.02em' }),
      h2: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '36px', tabletFontSize: '30px', mobileFontSize: '24px', fontWeight: '800', lineHeight: '1.2', letterSpacing: '-0.02em' }),
      h3: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '24px', tabletFontSize: '21px', mobileFontSize: '19px', fontWeight: '700', lineHeight: '1.3' }),
      h4: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '20px', tabletFontSize: '18px', mobileFontSize: '17px', fontWeight: '700', lineHeight: '1.35' }),
      h5: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '17px', fontWeight: '600', lineHeight: '1.4' }),
      h6: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '15px', fontWeight: '600', lineHeight: '1.4' }),
      body: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '16px', mobileFontSize: '15px', fontWeight: '400', lineHeight: '1.6' }),
      paragraph: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '16px', mobileFontSize: '15px', fontWeight: '400', lineHeight: '1.7' }),
      navigation: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '14px', fontWeight: '500', lineHeight: '1.4' }),
      buttons: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '14px', fontWeight: '600', lineHeight: '1.2' }),
      labels: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '12px', fontWeight: '600', letterSpacing: '0.05em', textTransform: 'uppercase' }),
      inputs: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '14px', fontWeight: '400', lineHeight: '1.4' }),
      footerText: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '14px', fontWeight: '400', lineHeight: '1.6' }),
      courseTitle: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '18px', mobileFontSize: '16px', fontWeight: '700', lineHeight: '1.35' }),
      productPrice: makeElementTypographyDefault({ fontFamily: 'Poppins', fontSize: '22px', mobileFontSize: '20px', fontWeight: '800', lineHeight: '1.2' }),
    },
  },
  { _id: false }
);

const typographySettingsSchema = new mongoose.Schema(
  {
    published: { type: typographyBlockSubSchema, default: () => ({}) },
    draft: { type: typographyBlockSubSchema, default: () => ({}) },
    customFonts: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        format: { type: String, default: 'woff2' },
      },
    ],
    hasUnpublishedChanges: { type: Boolean, default: false },
    lastPublishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TypographySettings', typographySettingsSchema);
