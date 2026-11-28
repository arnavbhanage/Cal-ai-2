import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getProfile, type UserProfile } from '../../db/profile';

type ProfileState = {
  profile: UserProfile | null;
  status: 'loading' | 'onboarding' | 'ready' | 'error';
  error: string | null;
  refresh: () => Promise<void>;
};
const ProfileContext = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<ProfileState['status']>('loading');
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      const saved = await getProfile();
      setProfile(saved); setStatus(saved ? 'ready' : 'onboarding'); setError(null);
    } catch (cause) {
      setStatus('error'); setError(cause instanceof Error ? cause.message : 'Could not open local profile');
    }
  }, []);
  useEffect(() => {
    void getProfile().then(saved => {
      setProfile(saved); setStatus(saved ? 'ready' : 'onboarding'); setError(null);
    }).catch(cause => {
      setStatus('error'); setError(cause instanceof Error ? cause.message : 'Could not open local profile');
    });
  }, []);
  return <ProfileContext.Provider value={{ profile, status, error, refresh }}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('ProfileProvider is missing');
  return value;
}
