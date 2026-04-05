import { Alert, Platform } from "react-native";
import type { ImagePickerOptions } from "expo-image-picker";

/**
 * Android: `allowsEditing: true` often breaks the system gallery/crop flow (picker never appears or closes immediately).
 * iOS: keep square crop for profile photos.
 */
export function buildCameraLaunchOptions(): ImagePickerOptions {
  if (Platform.OS === "android") {
    return { allowsEditing: false, quality: 0.85 };
  }
  return { allowsEditing: true, aspect: [1, 1], quality: 0.85 };
}

export function buildLibraryLaunchOptions(): ImagePickerOptions {
  if (Platform.OS === "android") {
    return { mediaTypes: ["images"], allowsEditing: false, quality: 0.85 };
  }
  return { mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.85 };
}

/** After Alert.dismiss, native image UI must not open in the same frame (Android especially). */
function scheduleAfterNativeAlert(fn: () => void) {
  const delay = Platform.OS === "android" ? 450 : 150;
  setTimeout(fn, delay);
}

export function showClientPhotoSourceAlert(onPick: (source: "camera" | "library") => void) {
  Alert.alert("Change photo", "Choose how to add a photo", [
    { text: "Cancel", style: "cancel" },
    {
      text: "Take photo",
      onPress: () => scheduleAfterNativeAlert(() => onPick("camera")),
    },
    {
      text: "Choose from gallery",
      onPress: () => scheduleAfterNativeAlert(() => onPick("library")),
    },
  ]);
}
