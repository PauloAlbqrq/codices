import { create } from "zustand";

type UserStoreAttributes = {
  token: string | null;
};

type UserStoreActions = {
  setToken: (token: string) => void;
};

type UserStoreType = UserStoreAttributes & UserStoreActions;

const useUserStore = create<UserStoreType>((set) => ({
  token: null,
  setToken: (token) => set((state) => ({ ...state, token: token })),
}));

export default useUserStore;
