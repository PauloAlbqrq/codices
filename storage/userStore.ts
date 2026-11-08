import { create } from "zustand";

type UserStoreAttributes = {
  accessToken: string | null;
};

type UserStoreActions = {
  setAccessToken: (token: string | null) => void;
};

type UserStoreType = UserStoreAttributes & UserStoreActions;

const useUserStore = create<UserStoreType>((set) => ({
  accessToken: null,
  setAccessToken: (token) => set((state) => ({ ...state, accessToken: token })),
}));

export default useUserStore;
