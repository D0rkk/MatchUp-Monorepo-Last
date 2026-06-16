import React from 'react';
import { Tabs } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { Home, CalendarDays, Trophy, User, Building } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';

export default function MainLayout() {
  const { isFacilityOwner } = useAuth();
  const { colors, isDark } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.secondary,
        tabBarStyle: {
          backgroundColor: isDark ? colors.card : colors.white,
          borderTopWidth: 1,
          borderTopColor: isDark ? colors.border : '#f0f0f0',
          height: 60,
          paddingBottom: 10,
          paddingTop: 5,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        }
      }}
    >
      {/* 1. ANA SAYFA */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Ana Sayfa',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />

      {/* 2. MAÇ PLANLAMA */}
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Maçlar',
          tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} />,
        }}
      />

      {/* 3. TAKIMLAR (oyuncu) veya HALı SAHA (sahibi) */}
      <Tabs.Screen
        name="teams"
        options={{
          title: 'Takımlar',
          tabBarIcon: ({ color, size }) => <Trophy size={size} color={color} />,
          href: isFacilityOwner ? null : undefined, // Sahibiyse gizle
        }}
      />

      <Tabs.Screen
        name="facilities/index"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="facilities/[id]"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      {/* 4. PROFİL */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />

      {/* --- GİZLİ SAYFALAR (Tab bar'da görünmez) --- */}
      
      <Tabs.Screen
        name="tactics"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="dashboard"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="team-chat"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="match-chat"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="discover"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="map"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="lineup"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="leaderboard"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="tournament-detail"
        options={{
          href: null,
          headerShown: false,
        }}
      />
    </Tabs>
  );
}