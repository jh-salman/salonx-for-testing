import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Expo merges `app.json` into `config` before this runs.
 * We only add `extra.apiUrl` so `expo-constants` can read the same base URL as Metro inlines from env.
 */
export default ({ config }: ConfigContext): ExpoConfig =>
  ({
    ...config,
    android: {
      ...config.android,
      /** Allow `http://` to local API in dev (Android 9+ blocks cleartext by default). */
      usesCleartextTraffic: true,
    },
    extra: {
      ...config.extra,
      apiUrl: process.env.EXPO_PUBLIC_API_URL?.trim() || undefined,
      cloudinaryCloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME,
      cloudinaryUploadPreset: process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
    },
  }) as ExpoConfig;
