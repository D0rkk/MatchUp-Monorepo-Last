import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { View, ActivityIndicator } from 'react-native';
import Colors from '../src/constants/Colors';

// Navigation Guard Component
const RootLayoutNav = () => {
    const { token, isLoading } = useAuth();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) {
            console.log("⏳ [Navigation Guard] Bekliyor, isLoading: true");
            return;
        }

        const inAuthGroup = segments[0] === 'Auth';
        const inMainGroup = segments[0] === 'main';
        // String karşılaştırması ile TypeScript hatasını önlüyoruz
        const currentPath = segments.join('/');
        const isRootOrIndex = currentPath === '' || currentPath === 'index';
        
        console.log("🔵 [Navigation Guard]", { 
            token: !!token, 
            inAuthGroup, 
            inMainGroup,
            isRootOrIndex,
            segments: currentPath,
            segmentsArray: segments
        });

        if (!token && !inAuthGroup) {
            // Token yoksa Welcome'a yönlendir
            console.log("➡️ [Navigation Guard] Token yok, WelcomeScreen'e yönlendiriliyor...");
            router.replace('/Auth/WelcomeScreen');
        } else if (token && (inAuthGroup || isRootOrIndex)) {
            // Token varsa ve Auth ekranlarındaysa veya root'taysa Main'e yönlendir
            console.log("➡️ [Navigation Guard] Token var, Main'e yönlendiriliyor...");
            router.replace('/main');
        } else {
            console.log("✅ [Navigation Guard] Yönlendirme gerekmiyor, yerinde kalıyor");
        }
    }, [token, isLoading, segments]);

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.dark }}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Auth" options={{ headerShown: false }} />
            <Stack.Screen name="main" options={{ headerShown: false }} />
            <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
    );
};

const RootLayout = () => {
    return (
        <AuthProvider>
            <RootLayoutNav />
        </AuthProvider>
    );
};

export default RootLayout;
