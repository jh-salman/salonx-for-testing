import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Persistent key/value backed by AsyncStorage (survives app restart).
 * Used for service timers, stopwatch card state, and related keys.
 */
export const sessionKV = {
  getItem(key: string): Promise<string | null> {
    return AsyncStorage.getItem(key);
  },
  setItem(key: string, value: string): Promise<void> {
    return AsyncStorage.setItem(key, value);
  },
  removeItem(key: string): Promise<void> {
    return AsyncStorage.removeItem(key);
  },
};
