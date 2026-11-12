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

export type Comment = {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    handle: string;
    displayName: string;
    avatarUrl: string | null;
  };
};

export type CommentPage = {
  comments: Comment[];
  nextCursor: string | null;
};

type PostDisplayStore = {
  currentPostCount: number;
  setCurrentPostCount: (currentPostCount: number) => void;
  posts: Post[];
  setPosts: (posts: Post[]) => void;
  commentPage: CommentPage;
  setCommentPage: (commentPage: CommentPage) => void;
};

const usePostDisplayStore = create<PostDisplayStore>((set) => ({
  currentPostCount: 0,
  setCurrentPostCount: (currentPostCount) => set({ currentPostCount }),
  posts: [],
  setPosts: (posts) => set({ posts }),
  commentPage: { comments: [], nextCursor: null },
  setCommentPage: (commentPage) => set({ commentPage }),
}));

export default usePostDisplayStore;
