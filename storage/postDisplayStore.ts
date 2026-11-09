import { create } from "zustand";

export type Post = {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    handle: string;
    displayName: string;
    avatarUrl: string | null;
  };
  summary: {
    positive: number;
    neutral: number;
    negative: number;
    total: number;
  };
  myReaction: string | null;
};

type PostDisplayStore = {
  posts: Post[];
  setPosts: (posts: Post[]) => void;
};

const usePostDisplayStore = create<PostDisplayStore>((set) => ({
  posts: [],
  setPosts: (posts) => set({ posts }),
}));

export default usePostDisplayStore;
