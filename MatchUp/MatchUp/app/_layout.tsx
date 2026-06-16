import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { View, ActivityIndicator } from 'react-native';
import Colors from '../src/constants/Colors';

// Navigation Guard Component
const RootLayoutNav = () => {
    const { token, user, isLoading } = useAuth();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) {
            console.log("⏳ [Navigation Guard] Bekliyor, isLoading: true");
            return;
        }

        const inAuthGroup = segments[0] === 'Auth';
        const inMainGroup = segments[0] === 'main';
        // Admin grubunda mı? (TypeScript hatasını önlemek için string'e cast ediyoruz)
        const inAdminGroup = (segments[0] as string) === 'admin';
        // String karşılaştırması ile TypeScript hatasını önlüyoruz
        const currentPath = segments.join('/');
        const isRootOrIndex = currentPath === '' || currentPath === 'index';
        
        console.log("🔵 [Navigation Guard]", { 
            token: !!token, 
            role: user?.role,
            inAuthGroup, 
            inMainGroup,
            inAdminGroup,
            isRootOrIndex,
            segments: currentPath,
            segmentsArray: segments
        });

        if (!token && !inAuthGroup) {
            // Token yoksa Welcome'a yönlendir
            console.log("➡️ [Navigation Guard] Token yok, WelcomeScreen'e yönlendiriliyor...");
            router.replace('/Auth/WelcomeScreen');
        } else if (token) {
            if (user?.role === 'pitch_owner') {
                // Tesis sahibi giriş yaptıysa veya admin grubunda değilse dashboard'a at
                if (inAuthGroup || isRootOrIndex || inMainGroup) {
                    console.log("➡️ [Navigation Guard] Tesis Sahibi, Admin Dashboard'a yönlendiriliyor...");
                    router.replace('/admin/dashboard' as any);
                }
            } else {
                // Normal oyuncu giriş yaptıysa
                if (inAuthGroup || isRootOrIndex || inAdminGroup) {
                    console.log("➡️ [Navigation Guard] Normal Oyuncu, Main'e yönlendiriliyor...");
                    router.replace('/main');
                }
            }
        } else {
            console.log("✅ [Navigation Guard] Yönlendirme gerekmiyor, yerinde kalıyor");
        }
    }, [token, user, isLoading, segments]);

    const { colors } = useTheme();

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Auth" options={{ headerShown: false }} />
            <Stack.Screen name="main" options={{ headerShown: false }} />
            <Stack.Screen name="admin" options={{ headerShown: false }} />
            <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
    );
};

const RootLayout = () => {
    return (
        <ThemeProvider>
            <AuthProvider>
                <RootLayoutNav />
            </AuthProvider>
        </ThemeProvider>
    );
};

export default RootLayout;
