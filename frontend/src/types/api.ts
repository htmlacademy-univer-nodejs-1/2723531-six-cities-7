import type { CityName, Location, Type } from './types';

export type ApiUser = {
  id: string;
  name: string;
  email: string;
  avatarPath: string;
  type: 'regular' | 'pro';
};
export type LoginResponse = { token: string; user: ApiUser };
export type ApiOfferPreview = {
  id: string;
  title: string;
  price: number;
  type: Type;
  isFavorite: boolean;
  postDate: string;
  city: CityName;
  location: Location;
  previewImage: string;
  isPremium: boolean;
  rating: number;
  commentCount: number;
};
export type ApiOffer = ApiOfferPreview & {
  description: string;
  images: string[];
  bedrooms: number;
  maxAdults: number;
  amenities: string[];
  user: ApiUser;
};
export type ApiComment = {
  id: string;
  text: string;
  postDate: string;
  rating: number;
  user: ApiUser;
};
export type OfferInput = Pick<ApiOffer,
  'title' | 'description' | 'postDate' | 'city' | 'previewImage' | 'images' |
  'isPremium' | 'type' | 'bedrooms' | 'maxAdults' | 'price' | 'amenities' | 'location'
>;
export type ApiError = {
  errorType: string;
  error: string;
  details: { property: string; messages: string[] }[];
};
