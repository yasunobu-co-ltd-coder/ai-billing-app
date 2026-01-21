import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../supabase';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    // Signup function that includes saving companyCode to Supabase
    async function signup(email, password, name, companyCode) {
        // 1. Sign up user
        const { data: { user }, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    displayName: name,
                    companyCode: companyCode,
                    role: 'admin'
                }
            }
        });

        if (authError) throw authError;

        if (user) {
            // 2. Save user profile to 'users' table
            // Note: In Supabase, it's common to use a trigger to create a user profile, 
            // but we'll do it manually here for simplicity as per migration plan.
            const { error: dbError } = await supabase
                .from('users')
                .insert({
                    id: user.id,
                    email: user.email,
                    displayName: name,
                    companyCode: companyCode,
                    role: 'admin',
                    createdAt: new Date().toISOString()
                });

            if (dbError) {
                console.error("Error creating user profile:", dbError);
                // Handle potential cleanup if needed, but for now just log
            }
        }

        return user;
    }

    function login(email, password) {
        return supabase.auth.signInWithPassword({
            email,
            password
        });
    }

    function logout() {
        return supabase.auth.signOut();
    }

    useEffect(() => {
        // Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setCurrentUser(session?.user ?? null);
            if (session?.user) {
                fetchUserProfile(session.user.id);
            } else {
                setLoading(false);
            }
        });

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
            setCurrentUser(session?.user ?? null);
            if (session?.user) {
                await fetchUserProfile(session.user.id);
            } else {
                setUserProfile(null);
            }
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    async function fetchUserProfile(userId) {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                console.error("Error fetching user profile:", error);
            } else {
                setUserProfile(data);
            }
        } catch (err) {
            console.error("Unexpected error fetching profile:", err);
        }
    }

    const value = {
        currentUser,
        userProfile,
        signup,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}
