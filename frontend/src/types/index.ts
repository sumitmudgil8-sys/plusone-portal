export interface Profile {
  id: string;
  name: string;
  age: number;
  location: string;
  bio: string;
  availability: string;
  isActive: boolean;
  images: ProfileImage[];
  createdAt: string;
}

export interface ProfileImage {
  id: string;
  profileId: string;
  s3Key?: string;
  isPrimary: boolean;
  order: number;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
}

export interface Session {
  id: string;
  sessionCode: string;
  client: Client;
  durationMinutes: number;
  startedAt?: string;
  expiresAt?: string;
  isActive: boolean;
  isRevoked: boolean;
  createdAt: string;
  profiles: SessionProfile[];
  viewLogs: ViewLog[];
}

export interface SessionProfile {
  profile: Profile;
}

export interface ViewLog {
  id: string;
  profileId: string;
  profile: Profile;
  viewCount: number;
  totalSeconds: number;
  firstViewed: string;
  lastViewed: string;
}

export interface ImageViewLog {
  id: string;
  imageId: string;
  revealCount: number;
  totalRevealSeconds: number;
}

export interface Admin {
  id: string;
  email: string;
  name: string;
}
