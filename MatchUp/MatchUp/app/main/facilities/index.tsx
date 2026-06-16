import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../../../src/constants/Colors';
import { ArrowLeft, Search, MapPin, Users } from 'lucide-react-native';
import { getAllFacilities } from '../../../src/api/facilityApi';

export default function FacilitiesList() {
    const router = useRouter();
    const [facilities, setFacilities] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFacilities = async () => {
            try {
                const res = await getAllFacilities();
                setFacilities(res || []);
            } catch (error) {
                console.log(error);
            } finally {
                setLoading(false);
            }
        };
        fetchFacilities();
    }, []);

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.card} 
            onPress={() => router.push({ pathname: '/main/facilities/[id]', params: { id: item.id } } as any)}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.name}>{item.name}</Text>
                {item.price_per_hour > 0 && (
                    <Text style={styles.price}>₺{item.price_per_hour}/saat</Text>
                )}
            </View>
            <View style={styles.infoRow}>
                <MapPin size={16} color={Colors.secondary} />
                <Text style={styles.infoText}>{item.location}</Text>
            </View>
            <View style={styles.infoRow}>
                <Users size={16} color={Colors.secondary} />
                <Text style={styles.infoText}>Kapasite: {item.capacity} Kişi</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeft size={24} color={Colors.dark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Halı Sahalar</Text>
                <View style={{ width: 24 }} />
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : facilities.length === 0 ? (
                <View style={styles.center}>
                    <Search size={48} color={Colors.border} />
                    <Text style={styles.emptyText}>Henüz sisteme kayıtlı bir halı saha bulunmuyor.</Text>
                </View>
            ) : (
                <FlatList
                    data={facilities}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: 'white', elevation: 3 },
    backBtn: { padding: 5 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    emptyText: { color: Colors.secondary, textAlign: 'center', marginTop: 15 },
    listContainer: { padding: 20 },
    card: { backgroundColor: 'white', padding: 20, borderRadius: 15, marginBottom: 15, elevation: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    name: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, flex: 1 },
    price: { fontSize: 16, fontWeight: 'bold', color: Colors.primary },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
    infoText: { color: Colors.secondary, marginLeft: 8, fontSize: 14 }
});
