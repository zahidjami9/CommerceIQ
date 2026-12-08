import axios from 'axios';
export function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const msg: unknown = error.response?.data?.message;
    if (typeof msg === 'string') return msg;
    if (Array.isArray(msg)) return msg.join('. ');
    if (!error.response) return 'Cannot reach CommerceIQ API. Check that the backend is running.';
  }
  return 'Something went wrong. Please try again.';
}
