import { createSlice } from '@reduxjs/toolkit';
import type { SiteData } from '../../types/state';
import { StoreSlice, SubmitStatus } from '../../const';
import { dropAuthorization } from '../user-process/user-process';
import {
  fetchOffers, fetchOffer, fetchPremiumOffers, fetchComments, postComment,
  postFavorite, fetchFavoriteOffers, logoutUser,
} from '../action';

const initialState: SiteData = {
  offers: [], isOffersLoading: true, offersError: null, offersRequestId: null,
  offer: null, activeOfferId: null, offerRequestId: null, isOfferLoading: false, offerError: null,
  favoriteOffers: [], favoritesRequestId: null, isFavoriteOffersLoading: false,
  premiumOffers: [], comments: [], commentStatus: SubmitStatus.Still,
};
export const siteData = createSlice({
  name: StoreSlice.SiteData,
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchOffers.pending, (state, action) => {
        state.isOffersLoading = true;
        state.offersError = null;
        state.offersRequestId = action.meta.requestId;
      })
      .addCase(fetchOffers.fulfilled, (state, action) => {
        if (state.offersRequestId !== action.meta.requestId) { return; }
        state.offers = action.payload;
        state.isOffersLoading = false;
      })
      .addCase(fetchOffers.rejected, (state, action) => {
        if (state.offersRequestId !== action.meta.requestId) { return; }
        state.isOffersLoading = false;
        state.offersError = 'Unable to load offers.';
      })
      .addCase(fetchFavoriteOffers.pending, (state, action) => {
        state.isFavoriteOffersLoading = true;
        state.favoritesRequestId = action.meta.requestId;
      })
      .addCase(fetchFavoriteOffers.fulfilled, (state, action) => {
        if (state.favoritesRequestId !== action.meta.requestId) { return; }
        state.favoriteOffers = action.payload;
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchFavoriteOffers.rejected, (state, action) => {
        if (state.favoritesRequestId !== action.meta.requestId) { return; }
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchOffer.pending, (state, action) => {
        state.activeOfferId = action.meta.arg;
        state.offerRequestId = action.meta.requestId;
        state.offerError = null;
        state.isOfferLoading = true;
        if (state.offer?.id !== action.meta.arg) {
          state.offer = null;
          state.comments = [];
          state.premiumOffers = [];
          state.commentStatus = SubmitStatus.Still;
        }
      })
      .addCase(fetchOffer.fulfilled, (state, action) => {
        if (state.offerRequestId !== action.meta.requestId) { return; }
        state.offer = action.payload;
        state.offers = state.offers.map(offer => offer.id === action.payload.id ? action.payload : offer);
        state.favoriteOffers = state.favoriteOffers.map(offer => offer.id === action.payload.id ? action.payload : offer);
        state.premiumOffers = state.premiumOffers.map(offer => offer.id === action.payload.id ? action.payload : offer);
        state.isOfferLoading = false;
      })
      .addCase(fetchOffer.rejected, (state, action) => {
        if (state.offerRequestId !== action.meta.requestId) { return; }
        state.isOfferLoading = false;
        state.offerError = 'Unable to load this offer.';
      })
      .addCase(fetchPremiumOffers.fulfilled, (state, action) => {
        if (state.offer?.city.name === action.meta.arg) { state.premiumOffers = action.payload; }
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        if (state.activeOfferId === action.meta.arg) { state.comments = action.payload; }
      })
      .addCase(postComment.pending, (state, action) => {
        if (state.activeOfferId === action.meta.arg.id) { state.commentStatus = SubmitStatus.Pending; }
      })
      .addCase(postComment.fulfilled, (state, action) => {
        if (state.activeOfferId !== action.meta.arg.id) { return; }
        state.comments = [action.payload, ...state.comments.filter(comment => comment.id !== action.payload.id)];
        state.commentStatus = SubmitStatus.Fullfilled;
      })
      .addCase(postComment.rejected, (state, action) => {
        if (state.activeOfferId === action.meta.arg.id) { state.commentStatus = SubmitStatus.Rejected; }
      })
      .addCase(postFavorite.fulfilled, (state, action) => {
        const offer = action.payload;
        state.offers = state.offers.map(item => item.id === offer.id ? offer : item);
        state.premiumOffers = state.premiumOffers.map(item => item.id === offer.id ? offer : item);
        if (state.offer?.id === offer.id) { state.offer = offer; }
        state.favoriteOffers = state.favoriteOffers.filter(item => item.id !== offer.id);
        if (offer.isFavorite) { state.favoriteOffers.push(offer); }
      })
      .addMatcher(action => logoutUser.fulfilled.match(action) || dropAuthorization.match(action), (state) => {
        state.favoriteOffers = [];
        state.favoritesRequestId = null;
        state.isFavoriteOffersLoading = false;
        state.offers.forEach(offer => { offer.isFavorite = false; });
        state.premiumOffers.forEach(offer => { offer.isFavorite = false; });
        if (state.offer) { state.offer.isFavorite = false; }
      });
  },
});
