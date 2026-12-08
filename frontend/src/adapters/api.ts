import { CityLocation } from '../const';
import type { ApiComment, ApiOffer, ApiOfferPreview, ApiUser, OfferInput } from '../types/api';
import type { Comment, NewOffer, Offer, OfferPreview, User } from '../types/types';

export const toUser = (user: ApiUser): User => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarPath,
  isPro: user.type === 'pro',
});

export const toOfferPreview = (offer: ApiOfferPreview): OfferPreview => ({
  id: offer.id,
  title: offer.title,
  price: offer.price,
  type: offer.type,
  isFavorite: offer.isFavorite,
  postDate: offer.postDate,
  city: { name: offer.city, location: CityLocation[offer.city] },
  location: offer.location,
  previewImage: offer.previewImage,
  isPremium: offer.isPremium,
  rating: offer.rating,
  commentCount: offer.commentCount,
});

export const toOffer = (offer: ApiOffer): Offer => ({
  ...toOfferPreview(offer),
  description: offer.description,
  images: offer.images,
  bedrooms: offer.bedrooms,
  maxAdults: offer.maxAdults,
  goods: offer.amenities,
  host: toUser(offer.user),
});

export const toComment = (comment: ApiComment): Comment => ({
  id: comment.id,
  comment: comment.text,
  date: comment.postDate,
  rating: comment.rating,
  user: toUser(comment.user),
});

export const toOfferInput = (offer: NewOffer | Offer): OfferInput => ({
  title: offer.title,
  description: offer.description,
  postDate: 'postDate' in offer ? offer.postDate : new Date().toISOString(),
  city: offer.city.name,
  previewImage: offer.previewImage,
  images: offer.images,
  isPremium: offer.isPremium,
  type: offer.type,
  bedrooms: offer.bedrooms,
  maxAdults: offer.maxAdults,
  price: offer.price,
  amenities: offer.goods,
  location: offer.location,
});
