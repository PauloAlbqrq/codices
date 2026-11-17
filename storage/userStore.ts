import { create } from "zustand";

export type UserProfile = {
  handle: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
};

type UserStoreAttributes = {
  accessToken: string | null;
  userId: string | null;
  profile: UserProfile | null;
};

type UserStoreActions = {
  setAccessToken: (token: string | null) => void;
  setUserId: (userId: string | null) => void;
  setProfile: (profile: UserProfile | null) => void;
};

type UserStoreType = UserStoreAttributes & UserStoreActions;

const useUserStore = create<UserStoreType>((set) => ({
  accessToken: null,
  userId: null,
  profile: null,
  setAccessToken: (token) => set({ accessToken: token }),
  setUserId: (userId) => set({ userId }),
  setProfile: (profile) => set({ profile }),
}));

export default useUserStore;
