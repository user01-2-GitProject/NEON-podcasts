import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, fetchAuthImage, type Me } from "./api";
import { useAuth } from "./auth";

type UserProfile = {
  user: Me | null;
  avatarUri: string | null;
  reload: () => void;
};

const Ctx = createContext<UserProfile>({ user: null, avatarUri: null, reload: () => {} });

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [user, setUser] = useState<Me | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!token) return;
    try {
      const me = await api.me(token);
      setUser(me);
      if (me.avatar_url) {
        const uri = await fetchAuthImage(token, me.avatar_url);
        setAvatarUri(uri);
      } else {
        setAvatarUri(null);
      }
    } catch {}
  }, [token]);

  useEffect(() => { reload(); }, [reload]);

  return <Ctx.Provider value={{ user, avatarUri, reload }}>{children}</Ctx.Provider>;
}

export function useUserProfile() {
  return useContext(Ctx);
}
