import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import Colors from '../../../src/constants/Colors';
import { ArrowLeft, MapPin, Users, Calendar as CalendarIcon, Clock, ShieldCheck, ExternalLink } from 'lucide-react-native';
import { getFacilityById, getFacilityCalendar, bookSlotAsPlayer } from '../../../src/api/facilityApi';
import { useAuth } from '../../../src/context/AuthContext';

const formatDate = (date: Date) => date.toISOString().split('T')[0];

const getWeekDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
        const nextDate = new Date(today);
        nextDate.setDate(today.getDate() + i);
        dates.push(nextDate);
    }
    return dates;
};

const HOURS = Array.from({ length: 17 }, (_, i) => `${(i + 8).toString().padStart(2, '0')}:00`);

export default function FacilityDetail() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const topScrollRef = useRef<ScrollView>(null);
    const leftScrollRef = useRef<ScrollView>(null);
    const { user } = useAuth();
    
    const [facility, setFacility] = useState<any>(null);
    const [weekDates, setWeekDates] = useState<Date[]>([]);
    const [slots, setSlots] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const fac = await getFacilityById(id as string);
            setFacility(fac);

            const dates = getWeekDates();
            setWeekDates(dates);
            
            const cal = await getFacilityCalendar(id as string, formatDate(dates[0]), formatDate(dates[dates.length - 1]));
            setSlots(cal.slots || []);
        } catch (error: any) {
            Alert.alert('Hata', error.message || 'Tesis detayları alınamadı.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenDirections = () => {
        if (!facility || !facility.latitude || !facility.longitude) return;
        
        const latLng = `${facility.latitude},${facility.longitude}`;
        const label = facility.name;
        
        Alert.alert(
            'Yol Tarifi',
            'Hangi uygulama ile yol tarifi almak istersiniz?',
            [
                { text: 'Google Haritalar', onPress: () => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latLng}`) },
                Platform.OS === 'ios' ? { text: 'Apple Haritalar', onPress: () => Linking.openURL(`http://maps.apple.com/?daddr=${latLng}`) } : null,
                { text: 'İptal', style: 'cancel' }
            ].filter(Boolean) as any
        );
    };

    const handleSlotPress = (date: Date, hour: string) => {
        const dateStr = formatDate(date);
        const booked = slots.find(s => s.booked_date.split('T')[0] === dateStr && s.start_time.startsWith(hour));

        if (booked) {
            return Alert.alert('Dolu', 'Bu saat dilimi dolu, lütfen başka bir saat seçin.');
        }

        Alert.alert(
            'Maç İlanı Oluştur',
            `${dateStr} tarihi saat ${hour} boş. Bu saat için maç ilanı oluşturup rakip aramak ister misiniz?\n\n(Sadece kaptanlar maç oluşturabilir)`,
            [
                { text: 'İptal', style: 'cancel' },
                { 
                    text: 'İlan Oluştur', 
                    onPress: async () => {
                        // Burada direkt slotu ayırtıp schedule sayfasına yönlendiriyoruz
                        try {
                            const endHour = `${(parseInt(hour.split(':')[0]) + 1).toString().padStart(2, '0')}:00`;
                            await bookSlotAsPlayer(id as string, dateStr, hour, endHour);
                            
                            // Başarılıysa doğrudan maç oluşturma ekranına yönlendir
                            router.push({ 
                                pathname: '/main/schedule', 
                                params: { 
                                    openModal: 'true',
                                    facilityId: id,
                                    facilityName: facility.name,
                                    facilityLat: facility.latitude,
                                    facilityLng: facility.longitude,
                                    bookDate: dateStr,
                                    bookTime: hour
                                } 
                            } as any);
                        } catch (err: any) {
                            Alert.alert('Hata', err.message || 'Rezervasyon yapılamadı. Kaptan olduğunuzdan emin olun.');
                        }
                    }
                }
            ]
        );
    };

    if (isLoading) {
        return (
            <View style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (!facility) {
        return (
            <View style={[styles.container, styles.center]}>
                <Text>Tesis bulunamadı.</Text>
                <TouchableOpacity onPress={() => router.back()} style={{marginTop: 20}}>
                    <Text style={{color: Colors.primary}}>Geri Dön</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeft size={24} color={Colors.dark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{facility.name}</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.infoCard}>
                    <Text style={styles.facilityName}>{facility.name}</Text>
                    {facility.price_per_hour > 0 && <Text style={styles.price}>₺{facility.price_per_hour} / Saat</Text>}
                    
                    <View style={styles.infoRow}>
                        <MapPin size={16} color={Colors.secondary} />
                        <Text style={styles.infoText}>{facility.location} - {facility.address}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Users size={16} color={Colors.secondary} />
                        <Text style={styles.infoText}>Kapasite: {facility.capacity} Kişi</Text>
                    </View>
                    {facility.description ? (
                        <Text style={styles.descText}>{facility.description}</Text>
                    ) : null}

                    {facility.latitude && facility.longitude && (
                        <View style={styles.mapContainer}>
                            <MapView
                                style={styles.map}
                                initialRegion={{
                                    latitude: parseFloat(facility.latitude),
                                    longitude: parseFloat(facility.longitude),
                                    latitudeDelta: 0.02,
                                    longitudeDelta: 0.02,
                                }}
                                scrollEnabled={false}
                                pitchEnabled={false}
                                rotateEnabled={false}
                                onPress={handleOpenDirections}
                            >
                                <Marker 
                                    coordinate={{
                                        latitude: parseFloat(facility.latitude),
                                        longitude: parseFloat(facility.longitude)
                                    }}
                                    title={facility.name}
                                    description="Yol tarifi almak için tıklayın"
                                    onPress={handleOpenDirections}
                                />
                            </MapView>
                        </View>
                    )}
                </View>

                <View style={styles.calendarSection}>
                    <View style={styles.calendarHeader}>
                        <CalendarIcon size={20} color={Colors.dark} />
                        <Text style={styles.calendarTitle}>Müsaitlik Takvimi</Text>
                    </View>
                    
                    <View style={styles.infoAlert}>
                        <ShieldCheck size={16} color={Colors.primary} style={{marginRight: 6}}/>
                        <Text style={styles.infoAlertText}>Yeşil saatler boştur. Rezervasyon yapmak için boş saate tıklayın (Sadece takım kaptanları yapabilir).</Text>
                    </View>

                    <View style={styles.gridContainer}>
                        {/* Pinned Top-Left Cell and Top Row */}
                        <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: '#eee' }}>
                            <View style={[styles.timeColumn, { borderRightWidth: 1, borderColor: '#eee' }]}>
                                <View style={[styles.headerCell, { borderBottomWidth: 0 }]} />
                            </View>
                            
                            <ScrollView 
                                horizontal 
                                showsHorizontalScrollIndicator={false}
                                ref={topScrollRef}
                                scrollEnabled={false}
                            >
                                {weekDates.map(date => {
                                    const dateStr = formatDate(date);
                                    const dayName = date.toLocaleDateString('tr-TR', { weekday: 'short' });
                                    const dayNum = date.getDate();
                                    return (
                                        <View key={dateStr} style={styles.dayColumn}>
                                            <View style={[styles.headerCell, { borderBottomWidth: 0 }]}>
                                                <Text style={styles.dayNum}>{dayNum}</Text>
                                                <Text style={styles.dayName}>{dayName}</Text>
                                            </View>
                                        </View>
                                    );
                                })}
                            </ScrollView>
                        </View>

                        {/* Main Body (Left Column + 2D Grid) */}
                        <View style={{ flex: 1, flexDirection: 'row' }}>
                            {/* Pinned Left Column */}
                            <View style={[styles.timeColumn, { borderRightWidth: 1, borderColor: '#eee' }]}>
                                <ScrollView 
                                    showsVerticalScrollIndicator={false}
                                    ref={leftScrollRef}
                                    scrollEnabled={false}
                                >
                                    {HOURS.map(hour => (
                                        <View key={hour} style={styles.timeCell}>
                                            <Text style={styles.timeText}>{hour}</Text>
                                        </View>
                                    ))}
                                </ScrollView>
                            </View>

                            {/* Scrollable Grid */}
                            <ScrollView 
                                horizontal 
                                showsHorizontalScrollIndicator={true}
                                onScroll={(e) => topScrollRef.current?.scrollTo({ x: e.nativeEvent.contentOffset.x, animated: false })}
                                scrollEventThrottle={16}
                            >
                                <ScrollView 
                                    showsVerticalScrollIndicator={true}
                                    onScroll={(e) => leftScrollRef.current?.scrollTo({ y: e.nativeEvent.contentOffset.y, animated: false })}
                                    scrollEventThrottle={16}
                                >
                                    <View style={{ flexDirection: 'row' }}>
                                        {weekDates.map(date => {
                                            const dateStr = formatDate(date);
                                            return (
                                                <View key={dateStr} style={styles.dayColumn}>
                                                    {HOURS.map(hour => {
                                                        const isBooked = slots.some(s => s.booked_date.split('T')[0] === dateStr && s.start_time.startsWith(hour));
                                                        return (
                                                            <TouchableOpacity 
                                                                key={hour} 
                                                                style={[styles.slotCell, isBooked ? styles.slotBooked : styles.slotFree]}
                                                                onPress={() => handleSlotPress(date, hour)}
                                                                activeOpacity={0.7}
                                                            >
                                                                <Text style={isBooked ? styles.slotTextBooked : styles.slotTextFree}>
                                                                    {isBooked ? 'Dolu' : 'Boş'}
                                                                </Text>
                                                            </TouchableOpacity>
                                                        );
                                                    })}
                                                </View>
                                            );
                                        })}
                                    </View>
                                </ScrollView>
                            </ScrollView>
                        </View>
                    </View>
                </View>
                <View style={{height: 40}}/>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    center: { justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: 'white', elevation: 3 },
    backBtn: { padding: 5 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, flex: 1, textAlign: 'center' },
    content: { flex: 1 },
    
    infoCard: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15, elevation: 2 },
    facilityName: { fontSize: 22, fontWeight: 'bold', color: Colors.dark, marginBottom: 5 },
    price: { fontSize: 18, fontWeight: 'bold', color: Colors.primary, marginBottom: 15 },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    infoText: { color: Colors.secondary, marginLeft: 8, fontSize: 14, flex: 1 },
    descText: { marginTop: 10, color: Colors.dark, fontSize: 14, lineHeight: 20, fontStyle: 'italic' },
    
    calendarSection: { backgroundColor: 'white', marginHorizontal: 20, padding: 15, borderRadius: 15, elevation: 2, marginBottom: 20 },
    calendarHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    calendarTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, marginLeft: 8 },
    infoAlert: { flexDirection: 'row', backgroundColor: '#e0e7ff', padding: 10, borderRadius: 8, marginBottom: 15, alignItems: 'center' },
    infoAlertText: { fontSize: 12, color: '#3730a3', flex: 1, fontWeight: '500' },

    gridContainer: { height: 400, backgroundColor: 'white', borderRadius: 10, borderWidth: 1, borderColor: '#eee', overflow: 'hidden' },
    timeColumn: { width: 60, backgroundColor: '#f9f9f9' },
    dayColumn: { width: 80, borderRightWidth: 1, borderColor: '#eee' },
    headerCell: { height: 50, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9f9f9' },
    timeCell: { height: 45, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderColor: '#eee' },
    slotCell: { height: 45, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderColor: '#fff', margin: 2, borderRadius: 6 },
    
    dayNum: { fontSize: 16, fontWeight: 'bold', color: Colors.dark },
    dayName: { fontSize: 12, color: Colors.secondary },
    timeText: { fontSize: 12, color: Colors.secondary, fontWeight: '500' },
    
    slotFree: { backgroundColor: '#10B981' },
    slotBooked: { backgroundColor: '#EF4444' },
    slotTextFree: { color: 'white', fontSize: 12, fontWeight: 'bold' },
    slotTextBooked: { color: 'white', fontSize: 12, fontWeight: 'bold' },
    mapContainer: { height: 150, borderRadius: 10, overflow: 'hidden', marginTop: 15, borderWidth: 1, borderColor: '#eee' },
    map: { width: '100%', height: '100%' }
});
