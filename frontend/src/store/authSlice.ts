import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResult, AuthUser } from '../types/auth';
interface AuthState { accessToken: string | null; user: AuthUser | null; }
const initialState: AuthState = { accessToken: null, user: null };
const authSlice = createSlice({ name: 'auth', initialState, reducers: {
  signedIn: (_state, action: PayloadAction<AuthResult>) => action.payload,
  signedOut: () => initialState,
}});
export const { signedIn, signedOut } = authSlice.actions;
export default authSlice.reducer;
