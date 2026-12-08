import store from '../store';
import type { Offer, OfferPreview, Comment, City, SortName, User } from './types';
import { AuthorizationStatus, SubmitStatus } from '../const';

export type SiteData = {
  offers: OfferPreview[];
  isOffersLoading: boolean;
  offersError: string | null;
  offersRequestId: string | null;
  offer: Offer | null;
  activeOfferId: string | null;
  offerRequestId: string | null;
  isOfferLoading: boolean;
  offerError: string | null;
  favoriteOffers: OfferPreview[];
  favoritesRequestId: string | null;
  isFavoriteOffersLoading: boolean;
  premiumOffers: OfferPreview[];
  comments: Comment[];
  commentStatus: SubmitStatus;
};
export type SiteProcess = { city: City; sorting: SortName };
export type UserProcess = { authorizationStatus: AuthorizationStatus; user: User['email'] };
export type State = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
