import type { History } from 'history';
import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { toast } from 'react-toastify';

import type { UserAuth, Offer, OfferPreview, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer } from '../types/types';
import type { ApiUser, ApiOffer, ApiOfferPreview, ApiComment, LoginResponse } from '../types/api';
import { toOffer, toOfferPreview, toComment, toOfferInput } from '../adapters/api';
import { ApiRoute, AppRoute, HttpCode, StoreSlice } from '../const';
import type { State } from '../types/state';
import { Token } from '../utils';

type Extra = { api: AxiosInstance; history: History };
type ThunkConfig = { extra: Extra };

export const fetchOffers = createAsyncThunk<OfferPreview[], undefined, ThunkConfig>('offers/fetch', async (_, { extra: { api } }) => {
  const { data } = await api.get<ApiOfferPreview[]>(ApiRoute.Offers);
  return data.map(toOfferPreview);
});

export const fetchFavoriteOffers = createAsyncThunk<OfferPreview[], undefined, ThunkConfig>('offers/fetch-favorite', async (_, { extra: { api } }) => {
  const { data } = await api.get<ApiOfferPreview[]>(ApiRoute.Favorite);
  return data.map(toOfferPreview);
});

export const fetchOffer = createAsyncThunk<Offer, string, ThunkConfig>('offer/fetch', async (id, { extra: { api, history } }) => {
  try {
    const { data } = await api.get<ApiOffer>(`${ApiRoute.Offers}/${id}`);
    return toOffer(data);
  } catch (error) {
    if ((error as AxiosError).response?.status === HttpCode.NotFound) {
      history.push(AppRoute.NotFound);
    }
    throw error;
  }
});

export const postOffer = createAsyncThunk<void, NewOffer, ThunkConfig>('offer/post-offer', async (offer, { extra: { api, history }, dispatch }) => {
  const { data } = await api.post<ApiOffer>(ApiRoute.Offers, toOfferInput(offer));
  dispatch(fetchOffers());
  history.push(`${AppRoute.Property}/${data.id}`);
});

export const editOffer = createAsyncThunk<void, Offer, ThunkConfig>('offer/edit-offer', async (offer, { extra: { api, history }, dispatch }) => {
  const { data } = await api.patch<ApiOffer>(`${ApiRoute.Offers}/${offer.id}`, toOfferInput(offer));
  dispatch(fetchOffers());
  dispatch(fetchFavoriteOffers());
  history.push(`${AppRoute.Property}/${data.id}`);
});

export const deleteOffer = createAsyncThunk<void, string, ThunkConfig>('offer/delete-offer', async (id, { extra: { api, history }, dispatch }) => {
  await api.delete(`${ApiRoute.Offers}/${id}`);
  dispatch(fetchOffers());
  dispatch(fetchFavoriteOffers());
  history.push(AppRoute.Root);
});

export const fetchPremiumOffers = createAsyncThunk<OfferPreview[], string, ThunkConfig>('offers/fetch-premium', async (city, { extra: { api } }) => {
  const { data } = await api.get<ApiOfferPreview[]>(ApiRoute.Premium, { params: { city } });
  return data.map(toOfferPreview);
});

export const fetchComments = createAsyncThunk<Comment[], string, ThunkConfig>('offer/fetch-comments', async (id, { extra: { api } }) => {
  const { data } = await api.get<ApiComment[]>(`${ApiRoute.Offers}/${id}/comments`);
  return data.map(toComment);
});

export const fetchUserStatus = createAsyncThunk<string, undefined, ThunkConfig>('user/fetch-status', async (_, { extra: { api } }) => {
  if (!Token.get()) {
    throw new Error('Войдите в приложение.');
  }
  const { data } = await api.get<ApiUser>(ApiRoute.Login);
  return data.email;
});

export const loginUser = createAsyncThunk<string, UserAuth, ThunkConfig>('user/login', async (credentials, { extra: { api, history }, dispatch }) => {
  const { data } = await api.post<LoginResponse>(ApiRoute.Login, credentials);
  Token.save(data.token);
  dispatch(fetchOffers());
  dispatch(fetchFavoriteOffers());
  history.push(AppRoute.Root);
  return data.user.email;
});

export const logoutUser = createAsyncThunk<void, undefined, ThunkConfig>('user/logout', async (_, { dispatch }) => {
  Token.drop();
  dispatch(fetchOffers());
});

export const registerUser = createAsyncThunk<string, UserRegister, ThunkConfig>('user/register', async ({ email, password, name, avatar, isPro }, { extra: { api, history }, dispatch }) => {
  await api.post<ApiUser>(ApiRoute.Register, { email, password, name, type: isPro ? 'pro' : 'regular' });
  let login: LoginResponse;
  try {
    const { data } = await api.post<LoginResponse>(ApiRoute.Login, { email, password });
    login = data;
  } catch (error) {
    toast.info('Аккаунт создан. Войдите с указанными email и паролем.');
    history.push(AppRoute.Login);
    throw error;
  }
  Token.save(login.token);
  if (avatar) {
    const payload = new FormData();
    payload.append('avatar', avatar);
    try {
      await api.post(ApiRoute.Avatar, payload);
    } catch (error) {
      if (!Token.get()) {
        history.push(AppRoute.Login);
        throw error;
      }
      toast.info('Аккаунт создан. Загрузка аватара не завершилась.');
    }
  }
  dispatch(fetchOffers());
  dispatch(fetchFavoriteOffers());
  history.push(AppRoute.Root);
  return login.user.email;
});

export const postComment = createAsyncThunk<Comment, CommentAuth, ThunkConfig>('offer/post-comment', async ({ id, comment, rating }, { extra: { api }, dispatch, getState }) => {
  const { data } = await api.post<ApiComment>(`${ApiRoute.Offers}/${id}/comments`, { text: comment, rating });
  const state = getState() as State;
  if (state[StoreSlice.SiteData].activeOfferId === id) {
    dispatch(fetchComments(id));
    dispatch(fetchOffer(id));
  }
  return toComment(data);
});

export const postFavorite = createAsyncThunk<Offer, FavoriteAuth, ThunkConfig>('offer/post-favorite', async ({ id, status }, { extra: { api, history } }) => {
  try {
    const path = `${ApiRoute.Offers}/${id}/favorite`;
    if (status) {
      await api.put(path);
    } else {
      await api.delete(path);
    }
    const { data } = await api.get<ApiOffer>(`${ApiRoute.Offers}/${id}`);
    return toOffer(data);
  } catch (error) {
    if ((error as AxiosError).response?.status === HttpCode.NoAuth) {
      history.push(AppRoute.Login);
    }
    throw error;
  }
});
