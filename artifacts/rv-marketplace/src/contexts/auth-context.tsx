import { createContext, useContext, type ReactNode } from "react";
import { useAuth, type AuthUser } from "@workspace/replit-auth-web";
import { useSavedListings } from "@/hooks/use-saved-listings";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
  savedIds: Set<number>;
  isSaved: (id: number) => boolean;
  toggleSave: (id: number) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const saved = useSavedListings(auth.isAuthenticated);

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        isLoading: auth.isLoading,
        isAuthenticated: auth.isAuthenticated,
        login: auth.login,
        logout: auth.logout,
        savedIds: saved.savedIds,
        isSaved: saved.isSaved,
        toggleSave: saved.toggleSave,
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
