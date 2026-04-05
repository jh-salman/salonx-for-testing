import { sessionKV } from "../utils/sessionKV";

const SESSION_TOKEN_KEY = "@salonx/api-session-token/v1";

export async function getSessionToken(): Promise<string | null> {
  try {
    return await sessionKV.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setSessionToken(token: string | null): Promise<void> {
  if (token == null || token === "") {
    await sessionKV.removeItem(SESSION_TOKEN_KEY).catch(() => {});
    return;
  }
  await sessionKV.setItem(SESSION_TOKEN_KEY, token).catch(() => {});
}
