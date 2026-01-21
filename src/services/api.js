import { supabase } from '../supabase';

const TABLE_NAME = 'subscriptions';

export const api = {
    // Fetch subscriptions for a specific company
    async fetchSubscriptions(companyCode) {
        if (!companyCode) return [];

        try {
            const { data, error } = await supabase
                .from(TABLE_NAME)
                .select('*')
                .eq('companyCode', companyCode);

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error("Error fetching subscriptions: ", error);
            return [];
        }
    },

    async addSubscription(subscription, companyCode) {
        try {
            const newSub = {
                ...subscription,
                companyCode,
                createdAt: new Date().toISOString(),
                status: subscription.status || 'active'
            };

            // Remove id if present to let DB generate it, or usage of uuid could work too.
            // Assuming Supabase auto-generates ID (bigint or uuid).
            delete newSub.id;

            const { data, error } = await supabase
                .from(TABLE_NAME)
                .insert(newSub)
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error("Error adding subscription: ", error);
            throw error;
        }
    },

    async updateSubscription(subscription) {
        try {
            const { id, ...updateData } = subscription;

            const { data, error } = await supabase
                .from(TABLE_NAME)
                .update(updateData)
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error("Error updating subscription: ", error);
            throw error;
        }
    },

    async deleteSubscription(id) {
        try {
            const { error } = await supabase
                .from(TABLE_NAME)
                .delete()
                .eq('id', id);

            if (error) throw error;
            return id;
        } catch (error) {
            console.error("Error deleting subscription: ", error);
            throw error;
        }
    },

    // User Management
    async fetchUsers(companyCode) {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('companyCode', companyCode);

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error("Error fetching users: ", error);
            return [];
        }
    },

    async deleteUser(userId) {
        try {
            // Note: Deleting a user from the 'users' table does NOT delete them from Auth.
            // Managing Auth users usually requires Service Role Key and server-side logic.
            // For now, we only delete the profile record.
            const { error } = await supabase
                .from('users')
                .delete()
                .eq('id', userId);

            if (error) throw error;
            return userId;
        } catch (error) {
            console.error("Error deleting user: ", error);
            throw error;
        }
    }
};
