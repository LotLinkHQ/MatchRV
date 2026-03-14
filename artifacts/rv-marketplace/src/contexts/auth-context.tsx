import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useAuth, type AuthUser } from "@workspace/replit-auth-web";
import { useSavedListings } from "@/hooks/use-saved-listings";

interface SavedSearch {
  id: number;
  name: string;
  filters: Record<string, unknown>;
  createdAt: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
  savedIds: Set<number>;
  savedCount: number;
  isSaved: (id: number) => boolean;
  toggleSave: (id: number) => Promise<boolean>;
  messageCount: number;
  savedSearches: SavedSearch[];
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const saved = useSavedListings(auth.isAuthenticated);
  const [messageCount, setMessageCount] = useState(0);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  useEffect(() => {
    if (!auth.isAuthenticated) {
      setMessageCount(0);
      setSavedSearches([]);
      return;
    }
    fetch("/api/user/messages", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.messages) {
          setMessageCount(data.messages.filter((m: { read: boolean }) => !m.read).length);
        }
      })
      .catch(() => {});
    fetch("/api/user/searches", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.searches) {
          setSavedSearches(data.searches.slice(0, 5));
        }
      })
      .catch(() => {});
  }, [auth.isAuthenticated]);

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        isLoading: auth.isLoading,
        isAuthenticated: auth.isAuthenticated,
        login: auth.login,
        logout: auth.logout,
        savedIds: saved.savedIds,
        savedCount: saved.savedIds.size,
        isSaved: saved.isSaved,
        toggleSave: saved.toggleSave,
        messageCount,
        savedSearches,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAppAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAppAuth must be used within AuthProvider");
  return ctx;
}
