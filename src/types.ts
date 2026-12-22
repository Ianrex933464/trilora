export type Locale = 'en' | 'ro';
export type Theme = 'light' | 'dark';
export type MediaType = 'video' | 'music' | 'image';

export interface LText {
  en: string;
  ro: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  passwordHash?: string;
  verified?: boolean;
  role?: string;
  color: string;
  vip?: boolean;
  bio: LText;
  location: string;
  joined: string;
  following: string[];
  followers: string[];
}

export interface MediaItem {
  id: string;
  type: MediaType;
  title: LText;
  description: LText;
  userId: string;
  category: string;
  thumb: string;
  duration: number;
  views: number;
  likes: string[];
  createdAt: string;
  tags: string[];
  featured?: boolean;
  collectionId?: string;
}

export interface Post {
  id: string;
  userId: string;
  text: LText;
  createdAt: string;
  likes: string[];
}

export interface Comment {
  id: string;
  mediaId: string;
  userId: string;
  text: LText;
  createdAt: string;
}

export interface Message {
  id: string;
  from: string;
  to: string;
  text: LText;
  createdAt: string;
  read: boolean;
}

export interface Group {
  id: string;
  name: LText;
  description: LText;
  thumb: string;
  members: string[];
  memberCount: number;
  category: LText;
}

export interface Collection {
  id: string;
  title: LText;
  cover: string;
  kind: 'audio' | 'video';
  minutes: number;
  userId: string;
}

export interface AppNotification {
  id: string;
  icon: 'heart' | 'user' | 'comment' | 'upload' | 'message';
  text: LText;
  href: string;
  createdAt: string;
  read: boolean;
}

export interface AppState {
  version: number;
  users: User[];
  media: MediaItem[];
  posts: Post[];
  comments: Comment[];
  messages: Message[];
  groups: Group[];
  collections: Collection[];
  notifications: AppNotification[];
  currentUserId: string | null;
  locale: Locale;
  theme: Theme;
}

export interface SearchResult {
  media: MediaItem[];
  users: User[];
  groups: Group[];
}

export interface ToastMessage {
  id: number;
  text: string;
}
