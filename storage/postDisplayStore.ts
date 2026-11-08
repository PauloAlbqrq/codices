import { create } from "zustand";
import IconType from "@/types/IconType";

type PostDisplayStoreAttributes = {
  id: string;
  author: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

type PostDisplayStoreActions = {
  setPost: (post: {}) => void;
};

type PostDisplayStoreType = PostDisplayStoreAttributes &
  PostDisplayStoreActions;

const useUiStore = create<PostDisplayStoreType>((set) => ({
  id: "",
  author: "",
  content: "",
  createdAt: "",
  updatedAt: "",
  setPost: (post) => set((state) => ({ ...state })),
}));

export default useUiStore;
