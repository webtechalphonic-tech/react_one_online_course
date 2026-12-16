const cloudinary = require('cloudinary').v2;
const WebsiteSettings = require('../models/WebsiteSettings');

async function getCloudinaryClient() {
  let cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  let apiKey = process.env.CLOUDINARY_API_KEY;
  let apiSecret = process.env.CLOUDINARY_API_SECRET;

  try {
    const settings = await WebsiteSettings.findOne().lean();
    if (settings?.integrations?.cloudinaryCloudName && settings?.integrations?.cloudinaryApiKey) {
      cloudName = settings.integrations.cloudinaryCloudName;
      apiKey = settings.integrations.cloudinaryApiKey;
      apiSecret = settings.integrations.cloudinaryApiSecret || apiSecret;
    }
  } catch {
    // ignore before DB ready
  }

  if (cloudName && apiKey && apiSecret && !cloudName.startsWith('your_')) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    return cloudinary;
  }
  return null;
}

module.exports = { getCloudinaryClient };
