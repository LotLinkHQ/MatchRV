import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useAuth, type AuthUser } from "@workspace/replit-auth-web";
import { useSavedListings } from "@/hooks/use-saved-listings";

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
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const saved = useSavedListings(auth.isAuthenticated);
  const [messageCount, setMessageCount] = useState(0);

  useEffect(() => {
    if (!auth.isAuthenticated) {
      setMessageCount(0);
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
