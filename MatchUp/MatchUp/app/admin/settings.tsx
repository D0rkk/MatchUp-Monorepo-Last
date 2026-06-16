import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import Colors from '../../src/constants/Colors';
import { getMyFacility, updateFacility } from '../../src/api/facilityApi';
import { ArrowLeft } from 'lucide-react-native';

export default function AdminSettings() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [facilityId, setFacilityId] = useState<number | null>(null);
    
    // Form fields
    const [name, setName] = useState('');
    const [location, setLocation] = useState('');
    const [address, setAddress] = useState('');
    const [capacity, setCapacity] = useState('14');
    const [pricePerHour, setPricePerHour] = useState('1500');
    const [description, setDescription] = useState('');
    
    // Harita konumu (Varsayılan: Balıkesir)
    const [selectedLocation, setSelectedLocation] = useState({
        latitude: 39.6484,
        longitude: 27.8826
    });

    useEffect(() => {
        loadFacility();
    }, []);

    const loadFacility = async () => {
        setIsLoading(true);
        try {
            const fac = await getMyFacility();
            if (fac && fac.id) {
                setFacilityId(fac.id);
                setName(fac.name || '');
                setLocation(fac.location || '');
                setAddress(fac.address || '');
                setCapacity(fac.capacity ? fac.capacity.toString() : '14');
                setPricePerHour(fac.price_per_hour ? fac.price_per_hour.toString() : '1500');
                setDescription(fac.description || '');
                if (fac.latitude && fac.longitude) {
                    setSelectedLocation({
                        latitude: parseFloat(fac.latitude),
                        longitude: parseFloat(fac.longitude)
                    });
                }
            } else {
                Alert.alert('Hata', 'Tesis bulunamadı, lütfen önce tesis profili oluşturun.');
                router.back();
            }
        } catch (error) {
            Alert.alert('Hata', 'Tesis bilgileri alınamadı.');
            router.back();
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = async () => {
        if (!name || !location || !address) {
            return Alert.alert('Uyarı', 'Lütfen Ad, İlçe/Konum ve Açık Adres alanlarını doldurun.');
        }

        setIsSubmitting(true);
        try {
            if (!facilityId) throw new Error('Tesis ID bulunamadı.');
            await updateFacility(facilityId, {
                name,
                location,
                address,
                latitude: selectedLocation.latitude,
                longitude: selectedLocation.longitude,
                capacity: parseInt(capacity) || 14,
                pricePerHour: parseFloat(pricePerHour) || 0,
                description
            });
            Alert.alert('Başarılı', 'Tesis bilgileriniz başarıyla güncellendi!', [
                { text: 'Tamam', onPress: () => router.back() }
            ]);
        } catch (error: any) {
            Alert.alert('Hata', error.message || 'Tesis güncellenirken bir hata oluştu.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={{ position: 'absolute', left: 20, bottom: 20 }}>
                    <ArrowLeft color="white" size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Tesis Ayarları</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.card}>
                    <Text style={styles.infoText}>
                        Tesis bilgilerinizi, adresinizi ve harita konumunuzu bu ekrandan güncelleyebilirsiniz.
                    </Text>

                    <Text style={styles.label}>Tesis Adı *</Text>
                    <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Örn: Yıldız Halı Saha" />

                    <Text style={styles.label}>İlçe / Bölge *</Text>
                    <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Örn: Altıeylül, Balıkesir" />

                    <Text style={styles.label}>Açık Adres *</Text>
                    <TextInput style={[styles.input, {height: 80}]} value={address} onChangeText={setAddress} placeholder="Açık adres..." multiline />

                    <Text style={styles.label}>Tesis Konumu (Haritadan Seçin) *</Text>
                    <View style={styles.mapContainer}>
                        <MapView
                            style={styles.map}
                            region={{
                                latitude: selectedLocation.latitude,
                                longitude: selectedLocation.longitude,
                                latitudeDelta: 0.05,
                                longitudeDelta: 0.05,
                            }}
                            onPress={(e) => setSelectedLocation(e.nativeEvent.coordinate)}
                        >
                            <Marker 
                                coordinate={selectedLocation} 
                                draggable
                                onDragEnd={(e) => setSelectedLocation(e.nativeEvent.coordinate)}
                                title="Tesis Konumu"
                                description="Konumu ayarlamak için sürükleyebilirsiniz"
                            />
                        </MapView>
                    </View>

                    <View style={styles.row}>
                        <View style={styles.col}>
                            <Text style={styles.label}>Kapasite (Kişi)</Text>
                            <TextInput style={styles.input} value={capacity} onChangeText={setCapacity} keyboardType="numeric" />
                        </View>
                        <View style={styles.col}>
                            <Text style={styles.label}>Saatlik Ücret (TL)</Text>
                            <TextInput style={styles.input} value={pricePerHour} onChangeText={setPricePerHour} keyboardType="numeric" />
                        </View>
                    </View>

                    <Text style={styles.label}>Hakkında / Açıklama</Text>
                    <TextInput style={[styles.input, {height: 100}]} value={description} onChangeText={setDescription} placeholder="Tesisiniz hakkında bilgi verin..." multiline />

                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSubmitting}>
                        {isSubmitting ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text style={styles.saveBtnText}>Değişiklikleri Kaydet</Text>
                        )}
                    </TouchableOpacity>
                </View>
                <View style={{ height: 50 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: Colors.dark, alignItems: 'center', justifyContent: 'center', position: 'relative' },
    headerTitle: { color: Colors.white, fontSize: 20, fontWeight: 'bold' },
    content: { flex: 1, padding: 20 },
    card: { backgroundColor: 'white', padding: 20, borderRadius: 15, elevation: 3 },
    infoText: { color: Colors.secondary, marginBottom: 20, lineHeight: 22, textAlign: 'center' },
    label: { fontSize: 14, color: Colors.secondary, marginBottom: 5, fontWeight: '500' },
    input: { backgroundColor: '#f5f5f5', borderRadius: 10, padding: 12, marginBottom: 15, color: Colors.dark },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    col: { flex: 0.48 },
    saveBtn: { backgroundColor: Colors.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
    saveBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    mapContainer: { height: 200, borderRadius: 10, overflow: 'hidden', marginBottom: 15, borderWidth: 1, borderColor: '#eee' },
    map: { width: '100%', height: '100%' }
});
