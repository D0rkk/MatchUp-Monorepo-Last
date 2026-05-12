import React from 'react';
import { Stack } from 'expo-router';

const AuthLayout = () => {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="WelcomeScreen" options={{ headerShown: false }} />
            <Stack.Screen name="LoginScreen" options={{ headerShown: false }} />
            <Stack.Screen name="RegisterScreen" options={{ headerShown: false }} />
            <Stack.Screen name="ForgotPasswordScreen" options={{ headerShown: false }} />
            <Stack.Screen name="AvatarCreatorScreen" options={{ headerShown: false }} />
        </Stack>
    );
};

export default AuthLayout;
