import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import MapView, { Marker, Callout, Region } from 'react-native-maps';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Check, MapPin } from 'lucide-react-native';
import { getMatches } from '../../src/api/matchApi';
import { useAuth } from '../../src/context/AuthContext';

export default function MapScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { user } = useAuth();
    
    const isPicking = params.isPicking === 'true';
    const focusMatchId = params.focusMatchId ? String(params.focusMatchId) : null;

    const mapRef = useRef<MapView>(null);
    const [matches, setMatches] = useState<any[]>([]);
    const [loading, setLoading] = useState(!isPicking);
    
    // Varsayılan Başlangıç Noktası (Türkiye Geneli)
    const [region, setRegion] = useState<Region>({
        latitude: 39.92077, 
        longitude: 32.85411, 
        latitudeDelta: 5.0,
        longitudeDelta: 5.0,
    });

    const [pickedLocation, setPickedLocation] = useState<{lat: number, lng: number} | null>(null);

    useEffect(() => {
        if (!isPicking) {
            fetchMapMatches();
        } else {
            setRegion({
                latitude: 39.92077, 
                longitude: 32.85411, 
                latitudeDelta: 0.05,
                longitudeDelta: 0.05
            });
        }
    }, [isPicking]);

    const fetchMapMatches = async () => {
        try {
            const data = await getMatches();
            
            // GARANTİ FİLTRE: Maç durumu pending (bekliyor) veya aradığımız maçın ID'si ise GÖSTER.
            const visibleMatches = data.filter((m: any) => 
                m.status === 'pending' || String(m.id) === focusMatchId
            );
            
            setMatches(visibleMatches);

            // ODALAKLANMA MANTIĞI
            if (focusMatchId) {
                const targetMatch = visibleMatches.find((m: any) => String(m.id) === focusMatchId);
                
                if (targetMatch && targetMatch.latitude && targetMatch.longitude) {
                    const targetRegion = {
                        latitude: Number(targetMatch.latitude),
                        longitude: Number(targetMatch.longitude),
                        latitudeDelta: 0.01, // Çok yakın zoom
                        longitudeDelta: 0.01,
                    };
                    
                    setRegion(targetRegion);

                    // KESİN ÇÖZÜM: Harita native motorunun render etmesini bekleyip, kamerayı uçuruyoruz
                    setTimeout(() => {
                        mapRef.current?.animateToRegion(targetRegion, 1500); // 1.5 saniyelik pürüzsüz uçuş
                    }, 500);
                }
            }
        } catch (error) {
            console.error("Harita maçları çekilemedi", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRegionChangeComplete = (newRegion: Region) => {
        if (isPicking) {
            setPickedLocation({
                lat: newRegion.latitude,
                lng: newRegion.longitude
            });
        }
    };

    const confirmLocation = () => {
        if (pickedLocation) {
            router.replace({
                pathname: '/main/schedule',
                params: {
                    fromMap: 'true',
                    pickedLat: pickedLocation.lat.toString(),
                    pickedLng: pickedLocation.lng.toString()
                }
            });
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.dark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {isPicking ? 'Konum Seç' : 'Sahalar & Maçlar'}
                </Text>
                <View style={{width: 24}} /> 
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <View style={{ flex: 1, position: 'relative' }}>
                    <MapView
                        ref={mapRef}
                        style={styles.map}
                        initialRegion={region} // Sürekli kilitlenmeyi önlemek için tekrar initialRegion'a döndük
                        onRegionChangeComplete={handleRegionChangeComplete}
                        showsUserLocation={true}
                    >
                        {!isPicking ? matches.map(match => {
                            if (match.latitude && match.longitude) {
                                return (
                                    <Marker
                                        key={match.id}
                                        coordinate={{
                                            latitude: Number(match.latitude),
                                            longitude: Number(match.longitude)
                                        }}
                                        // Odaklanılan maçı yeşil, diğerlerini lacivert yap
                                        pinColor={String(match.id) === focusMatchId ? Colors.success : Colors.primary}
                                        // Odaklanılan maçın zIndex'ini yüksek tut ki diğer pinlerin altında kalmasın
                                        style={{ zIndex: String(match.id) === focusMatchId ? 10 : 1 }}
                                    >
                                        <Callout style={styles.callout}>
                                            <View>
                                                <Text style={styles.calloutTitle}>{match.home_team_name}</Text>
                                                <Text style={styles.calloutText}>{match.location}</Text>
                                                <Text style={styles.calloutText}>
                                                    {new Date(match.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                </Text>
                                            </View>
                                        </Callout>
                                    </Marker>
                                );
                            }
                            return null;
                        }) : null}
                    </MapView>

                    {isPicking ? (
                        <View style={styles.centerPinContainer} pointerEvents="none">
                            <MapPin size={40} color={Colors.danger} fill={Colors.danger} />
                        </View>
                    ) : null}

                    {isPicking ? (
                        <TouchableOpacity style={styles.confirmButton} onPress={confirmLocation}>
                            <Check size={24} color="white" style={{marginRight: 10}} />
                            <Text style={styles.confirmButtonText}>Bu Konumu Seç</Text>
                        </TouchableOpacity>
                    ) : null}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background, paddingTop: 50 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 15, backgroundColor: 'white', elevation: 3, zIndex: 10 },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    
    map: { width: '100%', height: '100%' },
    
    callout: { width: 150, padding: 5 },
    calloutTitle: { fontWeight: 'bold', fontSize: 14, color: Colors.dark, marginBottom: 2 },
    calloutText: { fontSize: 12, color: Colors.secondary },

    centerPinContainer: { position: 'absolute', top: '50%', left: '50%', marginTop: -40, marginLeft: -20, zIndex: 5 },
    
    confirmButton: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: Colors.success, flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 25, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 3 },
    confirmButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' }
});