import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from '../store/store';
import { signedIn, signedOut } from '../store/authSlice';
import type { AuthResult } from '../types/auth';
export function useAuth() {
  const auth = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch<AppDispatch>();
  return { ...auth, signIn: (result: AuthResult) => dispatch(signedIn(result)), signOut: () => dispatch(signedOut()) };
}
