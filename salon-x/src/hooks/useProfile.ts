import { useAuth } from "../context/AuthContext";

export type UseProfileResult = {
  isAuthed: boolean;
  displayName: string | null;
};

export function useProfile(): UseProfileResult {
  const { isAuthed } = useAuth();
  return {
    isAuthed,
    displayName: null,
  };
}
