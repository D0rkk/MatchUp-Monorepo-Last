import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import Colors from '../../src/constants/Colors';
import { LogOut, Home, Calendar, Trophy, AlertTriangle, PlusCircle, Settings } from 'lucide-react-native';
import { getMyFacility } from '../../src/api/facilityApi';

export default function AdminDashboard() {
    const { logout, user } = useAuth();
    const router = useRouter();
    const [hasFacility, setHasFacility] = useState<boolean | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            const checkFacility = async () => {
                setIsLoading(true);
                try {
                    const fac = await getMyFacility();
                    setHasFacility(!!fac && !!fac.id);
                } catch (error) {
                    setHasFacility(false);
                } finally {
                    setIsLoading(false);
                }
            };
            checkFacility();
        }, [])
    );

    const handleLogout = async () => {
        await logout();
        router.replace('/Auth/WelcomeScreen' as any);
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Tesis Yönetimi</Text>
                <TouchableOpacity onPress={handleLogout}>
                    <LogOut size={24} color={Colors.white} />
                </TouchableOpacity>
            </View>

            {isLoading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <View style={styles.content}>
                    <View style={styles.welcomeCard}>
                        <Home size={40} color={Colors.primary} style={{ marginBottom: 15 }} />
                        <Text style={styles.welcomeText}>Hoş Geldiniz,</Text>
                        <Text style={styles.userNameText}>{user?.fullName || 'Tesis Sahibi'}</Text>
                        
                        {!hasFacility ? (
                            <View style={styles.alertBox}>
                                <AlertTriangle size={24} color={Colors.white} style={{marginBottom: 5}}/>
                                <Text style={styles.alertText}>
                                    Sistemi kullanabilmek için öncelikle halı sahanızın (tesisinizin) profilini oluşturmalısınız.
                                </Text>
                            </View>
                        ) : (
                            <Text style={styles.infoText}>
                                Burası tesis yöneticileri için ayrılmış özel kontrol panelidir. Yakında daha fazla özellik eklenecektir.
                            </Text>
                        )}
                    </View>

                    {!hasFacility ? (
                        <TouchableOpacity 
                            style={styles.setupCard}
                            onPress={() => router.push('/admin/setup' as any)}
                        >
                            <PlusCircle size={32} color={Colors.white} />
                            <Text style={styles.setupCardTitle}>Tesis Profilini Oluştur</Text>
                        </TouchableOpacity>
                    ) : (
                        <>
                            <TouchableOpacity 
                                style={styles.navCard}
                                onPress={() => router.push('/admin/calendar' as any)}
                            >
                                <View style={styles.iconContainer}>
                                    <Calendar size={28} color={Colors.white} />
                                </View>
                                <View style={styles.navCardTextContainer}>
                                    <Text style={styles.navCardTitle}>Müsaitlik Takvimi</Text>
                                    <Text style={styles.navCardDesc}>Tesisinizin boş ve dolu saatlerini yönetin, yeni randevu ekleyin.</Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.navCard, { marginTop: 15 }]}
                                onPress={() => router.push('/admin/tournaments' as any)}
                            >
                                <View style={[styles.iconContainer, { backgroundColor: Colors.secondary }]}>
                                    <Trophy size={28} color={Colors.white} />
                                </View>
                                <View style={styles.navCardTextContainer}>
                                    <Text style={styles.navCardTitle}>Turnuva Yönetimi</Text>
                                    <Text style={styles.navCardDesc}>Yeni turnuvalar oluşturun, katılımları takip edin ve fikstür (bracket) oluşturun.</Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.navCard, { marginTop: 15 }]}
                                onPress={() => router.push('/admin/settings' as any)}
                            >
                                <View style={[styles.iconContainer, { backgroundColor: Colors.dark }]}>
                                    <Settings size={28} color={Colors.white} />
                                </View>
                                <View style={styles.navCardTextContainer}>
                                    <Text style={styles.navCardTitle}>Tesis Ayarları</Text>
                                    <Text style={styles.navCardDesc}>Tesisinizin adresini, harita konumunu, ücret ve kapasitesini güncelleyin.</Text>
                                </View>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        backgroundColor: Colors.dark,
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    headerTitle: {
        color: Colors.white,
        fontSize: 20,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
    },
    welcomeCard: {
        backgroundColor: Colors.white,
        padding: 30,
        borderRadius: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        marginBottom: 30,
    },
    welcomeText: {
        fontSize: 18,
        color: Colors.secondary,
        marginBottom: 5,
    },
    userNameText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.dark,
        marginBottom: 20,
    },
    infoText: {
        textAlign: 'center',
        color: Colors.secondary,
        lineHeight: 22,
    },
    alertBox: {
        backgroundColor: '#FF6B6B',
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
    },
    alertText: {
        color: Colors.white,
        textAlign: 'center',
        fontWeight: 'bold',
        fontSize: 14,
        lineHeight: 20,
    },
    setupCard: {
        backgroundColor: Colors.success,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        borderRadius: 15,
        elevation: 4,
    },
    setupCardTitle: {
        color: Colors.white,
        fontSize: 18,
        fontWeight: 'bold',
        marginLeft: 15,
    },
    navCard: {
        backgroundColor: Colors.white,
        flexDirection: 'row',
        padding: 20,
        borderRadius: 20,
        alignItems: 'center',
        marginTop: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    iconContainer: {
        backgroundColor: Colors.primary,
        padding: 15,
        borderRadius: 15,
        marginRight: 15,
    },
    navCardTextContainer: {
        flex: 1,
    },
    navCardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.dark,
        marginBottom: 5,
    },
    navCardDesc: {
        fontSize: 14,
        color: Colors.secondary,
    }
});
