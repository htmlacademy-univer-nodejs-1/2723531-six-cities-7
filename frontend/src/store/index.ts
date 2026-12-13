import { configureStore } from '@reduxjs/toolkit';
import { createAPI } from '../api';
import { rootReducer } from './root-reducer';
import { fetchOffers, fetchFavoriteOffers, fetchUserStatus } from './action';
import { dropAuthorization } from './user-process/user-process';
import history from '../history';

const api = createAPI(() => {
  store.dispatch(dropAuthorization());
  store.dispatch(fetchOffers());
});
const store = configureStore({
  reducer: rootReducer,
  middleware: getDefaultMiddleware => getDefaultMiddleware({thunk: {extraArgument: {api, history}}}),
});
store.dispatch(fetchUserStatus()).then(action => {
  store.dispatch(fetchOffers());
  if (fetchUserStatus.fulfilled.match(action)) { store.dispatch(fetchFavoriteOffers()); }
});
export default store;
