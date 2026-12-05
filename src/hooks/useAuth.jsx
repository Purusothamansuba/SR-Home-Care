import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadUserDetails = useCallback(async (currentUser) => {
    if (!currentUser) {
      setProfile(null)
      setIsAdmin(false)
      return
    }
    try {
      const [profileData, adminStatus] = await Promise.all([
        authService.getProfile(currentUser.id).catch(() => null),
        authService.checkIsAdmin(currentUser.id).catch(() => false),
      ])
      setProfile(profileData)
      setIsAdmin(adminStatus)
    } catch {
      setProfile(null)
      setIsAdmin(false)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const currentSession = data?.session || null
      setSession(currentSession)
      setUser(currentSession?.user || null)
      await loadUserDetails(currentSession?.user || null)
      if (mounted) setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setUser(nextSession?.user || null)
      await loadUserDetails(nextSession?.user || null)
      if (mounted) setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadUserDetails])

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadUserDetails(user)
    }
  }, [user, loadUserDetails])

  const value = {
    session,
    user,
    profile,
    isAdmin,
    loading,
    isAuthenticated: Boolean(user),
    refreshProfile,
    signInWithGoogle: authService.signInWithGoogle,
    signOut: authService.signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
