import { Background, Paint } from "./Paint";

// Estilo de perfil aplicável a uma interface. `background`/`cardBackground`
// aceitam imagem além de cor/degradê.
export type ProfileStyles = {
  background: Background;
  cardBackground: Background;
  textColor: Paint;
  postTextColor: Paint;
  headerColor: Paint;
  accentColor: Paint;
  buttonColor: Paint;
  buttonTextColor: Paint;
  borderColor: Paint;
  borderRadius: string;
  fontChoice: string;
  iconStyle: string;
};

export type UserPageStyles = ProfileStyles;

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
