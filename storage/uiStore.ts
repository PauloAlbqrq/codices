import { create } from "zustand";

type UiStoreAttributes = {
  iconTheme: string;
};

type UiStoreActions = {
  setIconTheme: (iconTheme: string) => void;
};

type UiStoreType = UiStoreAttributes & UiStoreActions;

const useUiStore = create<UiStoreType>((set) => ({
  iconTheme: "none",
  setIconTheme: (iconTheme) =>
    set((state) => ({ ...state, iconTheme: iconTheme })),
}));

export default useUiStore;
