import { create } from "zustand";

type UserStoreAttributes = {
  accessToken: string | null;
};

type UserStoreActions = {
  setAccessToken: (token: string | null) => void;
};

type UserStoreType = UserStoreAttributes & UserStoreActions;

const useUserStore = create<UserStoreType>(
  (set: (arg0: (state: any) => any) => any) => ({
    accessToken: null,
    setAccessToken: (token: any) =>
      set((state: any) => ({ ...state, accessToken: token })),
  }),
);

export default useUserStore;
