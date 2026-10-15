import { create } from "zustand";
import IconType from "@/types/IconType";

type UiStoreAttributes = {
  iconTheme: IconType;
};

type UiStoreActions = {
  setIconTheme: (iconTheme: IconType) => void;
};

type UiStoreType = UiStoreAttributes & UiStoreActions;

const useUiStore = create<UiStoreType>((set) => ({
  iconTheme: "haiku",
  setIconTheme: (iconTheme) =>
    set((state) => ({ ...state, iconTheme: iconTheme })),
}));

export default useUiStore;
