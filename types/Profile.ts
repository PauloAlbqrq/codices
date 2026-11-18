import { Paint } from "./Paint";

export type UserPageStyles = {
  background: Paint;
  cardBackground: Paint;
  textColor: Paint;
  accentColor: Paint;
  buttonColor: Paint;
  buttonTextColor: Paint;
  borderColor: Paint;
  borderRadius: string;
  fontChoice: string;
  iconStyle: string;
};

export type UserProfileData = {
  userId: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  createdAt: string; // ISO date string
  styles: UserPageStyles;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
};
