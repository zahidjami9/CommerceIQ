import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice';
export const store = configureStore({ reducer: { auth }, devTools: false });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
