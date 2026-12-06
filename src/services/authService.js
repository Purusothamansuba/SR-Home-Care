import { supabase, isSupabaseConfigured } from '../lib/supabase'

export const authService = {
  async signInWithGoogle(redirectTo) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured. Check your environment variables.')
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
    if (error) throw error
    return data
  },

  async signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  async getSession() {
    if (!supabase) return null
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    return data.session
  },

  async getProfile(userId) {
    if (!supabase || !userId) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    return data
  },

  async ensureProfile(user) {
    if (!supabase || !user?.id) return null
    const existing = await this.getProfile(user.id)
    if (existing) return existing

    const fallbackName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      (user.email ? user.email.split('@')[0] : 'Customer')

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fallbackName,
          email: user.email ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id', ignoreDuplicates: true }
      )
      .select()
      .maybeSingle()

    if (error) throw error
    return data || (await this.getProfile(user.id))
  },

  async updateProfile(userId, updates) {
    if (!supabase || !userId) throw new Error('Authentication required')

    const { data: existing, error: lookupError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle()

    if (lookupError) throw lookupError

    const payload = {
      full_name: updates.full_name ?? null,
      email: updates.email ?? null,
      phone: updates.phone ?? null,
      updated_at: new Date().toISOString(),
    }

    if (existing?.id) {
      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select()
        .single()
      if (error) throw error
      return data
    }

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        ...payload,
      })
      .select()
      .single()
    if (error) throw error
    return data
  },

  async checkIsAdmin(userId) {
    if (!supabase || !userId) return false
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
    if (error) {
      // RLS will deny non-admins or return empty; never grant admin on error
      return false
    }
    return Boolean(data?.user_id)
  },

  async getAddresses(userId) {
    if (!supabase || !userId) return []
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  async saveAddress(userId, address) {
    if (!supabase || !userId) throw new Error('Authentication required')

    if (address.is_default) {
      await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', userId)
    }

    const payload = {
      user_id: userId,
      full_name: String(address.full_name ?? '').trim(),
      phone: String(address.phone ?? address.mobile ?? '').trim(),
      address_line1: String(address.address_line1 ?? address.address_line_1 ?? '').trim(),
      address_line2: String(address.address_line2 ?? address.address_line_2 ?? '').trim() || null,
      area: String(address.area ?? '').trim() || null,
      city: String(address.city ?? '').trim(),
      district: String(address.district ?? '').trim(),
      state: 'Tamil Nadu',
      pincode: String(address.pincode ?? '').trim(),
      is_default: Boolean(address.is_default),
    }

    if (address.id) {
      const { data, error } = await supabase
        .from('addresses')
        .update(payload)
        .eq('id', address.id)
        .eq('user_id', userId)
        .select()
        .single()
      if (error) throw error
      return data
    }

    const { data, error } = await supabase
      .from('addresses')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async deleteAddress(userId, addressId) {
    if (!supabase || !userId) throw new Error('Authentication required')
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', addressId)
      .eq('user_id', userId)
    if (error) throw error
  },
}
