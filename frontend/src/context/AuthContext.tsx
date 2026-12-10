"use client";

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    fetchMe,
    getDemoRole,
    isBackendOffline,
    loginApi,
    logoutApi,
    registerApi,
    setDemoRole,
} from "@/lib/api";
import type { LoginPayload, RegisterPayload, Role, User } from "@/types";

interface AuthContextValue {
    user: User | null;
    role: Role;
    loading: boolean;
    isOfflineDemo: boolean;
    login: (payload: LoginPayload) => Promise<User>;
    register: (payload: RegisterPayload) => Promise<User>;
    logout: () => Promise<void>;
    switchDemoRole: (nextRole: Role) => Promise<void>;
    refreshAuth: () => Promise<void>;
    updateCurrentUser: (nextUser: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [isOfflineDemo, setIsOfflineDemo] = useState<boolean>(false);

    const refreshAuth = useCallback(async () => {
        setLoading(true);
        try {
            const me = await fetchMe();
            setUser(me);
            setIsOfflineDemo(isBackendOffline());
        } catch {
            setUser(null);
            setIsOfflineDemo(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshAuth();
    }, [refreshAuth]);

    const login = useCallback(async (payload: LoginPayload): Promise<User> => {
        const res = await loginApi(payload);
        setUser(res.user);
        setIsOfflineDemo(isBackendOffline());
        return res.user;
    }, []);

    const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
        const res = await registerApi(payload);
        setUser(res.user);
        setIsOfflineDemo(isBackendOffline());
        return res.user;
    }, []);

    const logout = useCallback(async () => {
        await logoutApi();
        setUser(null);
        setIsOfflineDemo(isBackendOffline());
    }, []);

    const switchDemoRole = useCallback(async (nextRole: Role) => {
        setDemoRole(nextRole);
        const me = await fetchMe();
        setUser(me);
        setIsOfflineDemo(true);
    }, []);

    const role: Role = useMemo(() => {
        if (user) return user.role;
        if (isOfflineDemo) return getDemoRole();
        return "visitor";
    }, [user, isOfflineDemo]);

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            role,
            loading,
            isOfflineDemo,
            login,
            register,
            logout,
            switchDemoRole,
            refreshAuth,
            updateCurrentUser: setUser,
        }),
        [user, role, loading, isOfflineDemo, login, register, logout, switchDemoRole, refreshAuth]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth harus digunakan di dalam AuthProvider");
    }
    return ctx;
}
