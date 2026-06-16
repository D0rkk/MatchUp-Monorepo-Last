import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal } from 'react-native';
import { getMyCalendar, bookSlot } from '../../src/api/facilityApi';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, X, Calendar as CalendarIcon, Clock, Users } from 'lucide-react-native';
import { useRouter } from 'expo-router';

// Helper function to format date as YYYY-MM-DD
const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
};

const getWeekDates = () => {
    const dates = [];
    const today = new Date();
    // Start from today and show next 14 days
    for (let i = 0; i < 14; i++) {
        const nextDate = new Date(today);
        nextDate.setDate(today.getDate() + i);
        dates.push(nextDate);
    }
    return dates;
};

const HOURS = Array.from({ length: 17 }, (_, i) => {
    const hour = i + 8; // 08:00 to 24:00
    return `${hour.toString().padStart(2, '0')}:00`;
});

export default function AdminCalendar() {
    const router = useRouter();
    const [weekDates, setWeekDates] = useState<Date[]>([]);
    const [slots, setSlots] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<any | null>(null);

    useEffect(() => {
        const dates = getWeekDates();
        setWeekDates(dates);
        fetchCalendar(dates[0], dates[dates.length - 1]);
    }, []);

    const fetchCalendar = async (start: Date, end: Date) => {
        setIsLoading(true);
        try {
            const data = await getMyCalendar(formatDate(start), formatDate(end));
            setSlots(data.slots || []);
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Takvim yüklenemedi.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSlotPress = (date: Date, hour: string) => {
        const dateStr = formatDate(date);
        // Find if it's booked
        const booked = slots.find(s => s.booked_date.split('T')[0] === dateStr && s.start_time.startsWith(hour));

        if (booked) {
            setSelectedSlot({ ...booked, type: 'booked', date: dateStr, hour });
        } else {
            setSelectedSlot({ type: 'free', date: dateStr, hour });
        }
        setModalVisible(true);
    };

    const handleManualBook = async () => {
        if (!selectedSlot || selectedSlot.type !== 'free') return;
        
        // Calculate end time (assuming 1 hour slot)
        const hourNum = parseInt(selectedSlot.hour.split(':')[0]);
        const endHour = `${(hourNum + 1).toString().padStart(2, '0')}:00`;

        try {
            await bookSlot(selectedSlot.date, selectedSlot.hour, endHour, "Manuel Eklendi");
            Alert.alert("Başarılı", "Rezervasyon oluşturuldu.");
            setModalVisible(false);
            // Refresh calendar
            fetchCalendar(weekDates[0], weekDates[weekDates.length - 1]);
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Rezervasyon yapılamadı.");
        }
    };

    const renderGrid = () => {
        return (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.gridContainer}>
                    {/* Header Row (Days) */}
                    <View style={styles.headerRow}>
                        <View style={styles.timeHeaderCell} />
                        {weekDates.map((date, idx) => {
                            const dayName = date.toLocaleDateString('tr-TR', { weekday: 'short' });
                            const dayNum = date.getDate();
                            return (
                                <View key={idx} style={styles.dayHeaderCell}>
                                    <Text style={styles.dayName}>{dayName}</Text>
                                    <Text style={styles.dayNum}>{dayNum}</Text>
                                </View>
                            );
                        })}
                    </View>

                    {/* Time Rows */}
                    <ScrollView showsVerticalScrollIndicator={false}>
                        {HOURS.map((hour, rowIdx) => (
                            <View key={rowIdx} style={styles.row}>
                                <View style={styles.timeCell}>
                                    <Text style={styles.timeText}>{hour}</Text>
                                </View>
                                {weekDates.map((date, colIdx) => {
                                    const dateStr = formatDate(date);
                                    const isBooked = slots.some(s => s.booked_date.split('T')[0] === dateStr && s.start_time.startsWith(hour));

                                    return (
                                        <TouchableOpacity
                                            key={`${rowIdx}-${colIdx}`}
                                            style={[styles.slotCell, isBooked ? styles.slotBooked : styles.slotFree]}
                                            onPress={() => handleSlotPress(date, hour)}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={styles.slotText}>{isBooked ? 'Dolu' : 'Boş'}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </ScrollView>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft color={Colors.white} size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Müsaitlik Takvimi</Text>
                <View style={{ width: 24 }} />
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <View style={styles.content}>
                    {renderGrid()}
                </View>
            )}

            {/* Modal */}
            <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalView}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Slot Detayı</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <X size={24} color={Colors.dark} />
                            </TouchableOpacity>
                        </View>

                        {selectedSlot && (
                            <View style={styles.modalContent}>
                                <View style={styles.detailRow}>
                                    <CalendarIcon size={20} color={Colors.primary} />
                                    <Text style={styles.detailText}>{selectedSlot.date}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Clock size={20} color={Colors.primary} />
                                    <Text style={styles.detailText}>{selectedSlot.hour}</Text>
                                </View>

                                {selectedSlot.type === 'booked' ? (
                                    <View style={styles.bookedInfo}>
                                        <Text style={styles.statusBadgeDolu}>Bu saat dolu</Text>
                                        {selectedSlot.match_id > 0 ? (
                                            <View style={styles.matchInfo}>
                                                <Users size={20} color={Colors.dark} style={{marginBottom: 10}} />
                                                <Text style={styles.teamName}>{selectedSlot.home_team}</Text>
                                                <Text style={styles.vsText}>VS</Text>
                                                <Text style={styles.teamName}>{selectedSlot.away_team}</Text>
                                            </View>
                                        ) : (
                                            <Text style={styles.manuelText}>Manuel Rezervasyon (Telefon vs.)</Text>
                                        )}
                                    </View>
                                ) : (
                                    <View style={styles.freeInfo}>
                                        <Text style={styles.statusBadgeBos}>Bu saat boş</Text>
                                        <Text style={styles.manuelDesc}>Telefonla veya dışarıdan gelen bir müşteri için bu saati kapatabilirsiniz.</Text>
                                        <TouchableOpacity style={styles.bookButton} onPress={handleManualBook}>
                                            <Text style={styles.bookButtonText}>Saati Kapat (Rezerve Et)</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20, backgroundColor: Colors.dark },
    backButton: { padding: 5 },
    headerTitle: { color: Colors.white, fontSize: 18, fontWeight: 'bold' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { flex: 1, padding: 10 },
    
    // Grid Styles
    gridContainer: { flexDirection: 'column', paddingBottom: 20 },
    headerRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#ddd', paddingBottom: 10, marginBottom: 10 },
    timeHeaderCell: { width: 60 },
    dayHeaderCell: { width: 80, alignItems: 'center', justifyContent: 'center' },
    dayName: { fontSize: 14, color: Colors.secondary, fontWeight: 'bold' },
    dayNum: { fontSize: 18, color: Colors.dark, fontWeight: 'bold' },
    
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
    timeCell: { width: 60, justifyContent: 'center', alignItems: 'flex-start' },
    timeText: { fontSize: 12, color: Colors.secondary, fontWeight: 'bold' },
    slotCell: { width: 75, height: 50, marginHorizontal: 2.5, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    slotFree: { backgroundColor: Colors.success + '40', borderWidth: 1, borderColor: Colors.success },
    slotBooked: { backgroundColor: Colors.danger + '40', borderWidth: 1, borderColor: Colors.danger },
    slotText: { fontSize: 12, fontWeight: 'bold', color: Colors.dark },

    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalView: { backgroundColor: 'white', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25, minHeight: 300 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
    modalContent: { marginTop: 10 },
    detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    detailText: { fontSize: 16, marginLeft: 10, color: Colors.dark, fontWeight: '500' },
    
    bookedInfo: { marginTop: 20, alignItems: 'center', backgroundColor: '#f9f9f9', padding: 20, borderRadius: 15 },
    statusBadgeDolu: { backgroundColor: Colors.danger, color: 'white', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 10, fontWeight: 'bold', overflow: 'hidden', marginBottom: 15 },
    matchInfo: { alignItems: 'center' },
    teamName: { fontSize: 18, fontWeight: 'bold', color: Colors.primary },
    vsText: { fontSize: 14, color: Colors.secondary, marginVertical: 5 },
    manuelText: { fontSize: 16, color: Colors.secondary, fontStyle: 'italic' },
    
    freeInfo: { marginTop: 20, alignItems: 'center', backgroundColor: '#f9f9f9', padding: 20, borderRadius: 15 },
    statusBadgeBos: { backgroundColor: Colors.success, color: 'white', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 10, fontWeight: 'bold', overflow: 'hidden', marginBottom: 10 },
    manuelDesc: { fontSize: 14, color: Colors.secondary, textAlign: 'center', marginBottom: 20 },
    bookButton: { backgroundColor: Colors.primary, paddingVertical: 12, paddingHorizontal: 30, borderRadius: 25 },
    bookButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
