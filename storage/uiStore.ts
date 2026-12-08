import { create } from "zustand";
import IconType from "@/types/IconType";
import type { ProfileStyles } from "@/types/Profile";

type UiStoreAttributes = {
  iconTheme: IconType;
  // Estilo do perfil que deve reger a interface atual (feed, perfil, criar
  // post). Null = visual padrão do app.
  profileStyles: ProfileStyles | null;
};

type UiStoreActions = {
  setIconTheme: (iconTheme: IconType) => void;
  setProfileStyles: (profileStyles: ProfileStyles | null) => void;
};

type UiStoreType = UiStoreAttributes & UiStoreActions;

const useUiStore = create<UiStoreType>((set) => ({
  iconTheme: "haiku",
  profileStyles: null,
  setIconTheme: (iconTheme) =>
    set((state) => ({ ...state, iconTheme: iconTheme })),
  setProfileStyles: (profileStyles) => set({ profileStyles }),
}));

export default useUiStore;
