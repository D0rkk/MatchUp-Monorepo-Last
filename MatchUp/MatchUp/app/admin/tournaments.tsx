import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Platform, Modal as RNModal } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Trophy, Plus, PlayCircle } from 'lucide-react-native';
import { getMyFacility } from '../../src/api/facilityApi';
import { createTournament, getMyFacilityTournaments, generateBracket } from '../../src/api/tournamentApi';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function AdminTournaments() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [facilityId, setFacilityId] = useState<number | null>(null);
    const [tournaments, setTournaments] = useState<any[]>([]);

    // Form states
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    
    const [startDate, setStartDate] = useState(new Date());
    const [endDate, setEndDate] = useState(new Date());
    const [startTime, setStartTime] = useState(new Date());
    
    const [maxTeams, setMaxTeams] = useState('8');
    const [entryFee, setEntryFee] = useState('100');
    const [prizePool, setPrizePool] = useState('500');

    // Picker visibility states
    const [showStartDate, setShowStartDate] = useState(false);
    const [showEndDate, setShowEndDate] = useState(false);
    const [showTime, setShowTime] = useState(false);
    const [showTeamsPicker, setShowTeamsPicker] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const fac = await getMyFacility();
            if (fac && fac.id) {
                setFacilityId(fac.id);
                const list = await getMyFacilityTournaments(fac.id);
                setTournaments(list || []);
            }
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Veriler yüklenemedi.");
        } finally {
            setIsLoading(false);
        }
    };

    const formatYMD = (date: Date) => {
        const offset = date.getTimezoneOffset() * 60000;
        const localISOTime = (new Date(date.getTime() - offset)).toISOString().slice(0, 10);
        return localISOTime;
    };

    const formatTime = (date: Date) => {
        return `${date.getHours().toString().padStart(2,'0')}:${date.getMinutes().toString().padStart(2,'0')}`;
    };

    const handleCreate = async () => {
        if (!facilityId) return Alert.alert("Hata", "Tesis bulunamadı.");
        if (!name) return Alert.alert("Uyarı", "Lütfen turnuva adını giriniz.");

        setIsSubmitting(true);
        try {
            await createTournament({
                facilityId,
                name,
                description,
                tournamentDate: formatYMD(startDate),
                endDate: formatYMD(endDate),
                startTime: formatTime(startTime),
                maxTeams: parseInt(maxTeams),
                entryFee: parseFloat(entryFee),
                prizePool: parseFloat(prizePool),
                bracketType: 'single_elimination'
            });
            Alert.alert("Başarılı", "Turnuva oluşturuldu ve Feed'de paylaşıldı!");
            
            setName('');
            setDescription('');
            
            loadData();
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Turnuva oluşturulamadı.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStartTournament = async (tournamentId: number) => {
        Alert.alert(
            "Turnuvayı Başlat",
            "Kuralar çekilecek ve turnuva başlayacak. Onaylıyor musunuz?",
            [
                { text: "İptal", style: "cancel" },
                { 
                    text: "Evet, Kuraları Çek", 
                    onPress: async () => {
                        try {
                            const res = await generateBracket(tournamentId);
                            Alert.alert("Başarılı", res.message || "Kuralar çekildi!");
                            loadData();
                        } catch (error: any) {
                            Alert.alert("Hata", error.message || "Kura çekilemedi (Yeterli takım olmayabilir).");
                        }
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft color={Colors.white} size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Turnuva Yönetimi</Text>
                <View style={{ width: 24 }} />
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    
                    {/* YENİ TURNUVA FORMU */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Plus size={20} color={Colors.primary} />
                            <Text style={styles.sectionTitle}>Yeni Turnuva Oluştur</Text>
                        </View>
                        
                        <View style={styles.formCard}>
                            <Text style={styles.label}>Turnuva Adı</Text>
                            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Örn: İlkbahar Kupası" />

                            <View style={styles.row}>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Başlangıç Tarihi</Text>
                                    <TouchableOpacity style={styles.pickerButton} onPress={() => setShowStartDate(true)}>
                                        <Text style={styles.pickerButtonText}>{formatYMD(startDate)}</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Bitiş Tarihi</Text>
                                    <TouchableOpacity style={styles.pickerButton} onPress={() => setShowEndDate(true)}>
                                        <Text style={styles.pickerButtonText}>{formatYMD(endDate)}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.row}>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Saat</Text>
                                    <TouchableOpacity style={styles.pickerButton} onPress={() => setShowTime(true)}>
                                        <Text style={styles.pickerButtonText}>{formatTime(startTime)}</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Takım Sayısı</Text>
                                    <TouchableOpacity style={styles.pickerButton} onPress={() => setShowTeamsPicker(true)}>
                                        <Text style={styles.pickerButtonText}>{maxTeams} Takım</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.row}>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Giriş Ücreti (TL)</Text>
                                    <TextInput style={styles.input} value={entryFee} onChangeText={setEntryFee} keyboardType="numeric" />
                                </View>
                                <View style={styles.col}>
                                    <Text style={styles.label}>Ödül Havuzu (TL)</Text>
                                    <TextInput style={styles.input} value={prizePool} onChangeText={setPrizePool} keyboardType="numeric" />
                                </View>
                            </View>

                            <TouchableOpacity 
                                style={styles.submitBtn} 
                                onPress={handleCreate}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color="white" />
                                ) : (
                                    <Text style={styles.submitBtnText}>Oluştur & Duyur</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* MEVCUT TURNUVALAR */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Trophy size={20} color={Colors.secondary} />
                            <Text style={styles.sectionTitle}>Turnuvalarım</Text>
                        </View>

                        {tournaments.length === 0 ? (
                            <Text style={styles.emptyText}>Henüz bir turnuva oluşturmadınız.</Text>
                        ) : (
                            tournaments.map((item, idx) => (
                                <View key={idx} style={styles.tournamentCard}>
                                    <View style={styles.tHeader}>
                                        <Text style={styles.tName}>{item.name}</Text>
                                        <View style={[styles.statusBadge, item.status === 'draft' ? styles.badgeDraft : styles.badgeOngoing]}>
                                            <Text style={styles.statusText}>{item.status === 'draft' ? 'Kayıt Bekliyor' : 'Aktif'}</Text>
                                        </View>
                                    </View>
                                    <Text style={styles.tInfo}>Başlangıç: {item.tournament_date.split('T')[0]} | Bitiş: {item.end_date ? item.end_date.split('T')[0] : 'Belirtilmedi'}</Text>
                                    <Text style={styles.tInfo}>Saat: {item.start_time} | Kapasite: {item.max_teams} Takım</Text>

                                    {item.status === 'draft' && (
                                        <TouchableOpacity style={styles.startBtn} onPress={() => handleStartTournament(item.id)}>
                                            <PlayCircle size={20} color="white" style={{marginRight: 8}} />
                                            <Text style={styles.startBtnText}>Kuraları Çek (Başlat)</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            ))
                        )}
                    </View>
                    <View style={{ height: 50 }} />

                    <RNModal visible={showStartDate} transparent animationType="slide">
                        <View style={styles.pickerModalOverlay}>
                            <View style={styles.pickerModalContent}>
                                <Text style={styles.pickerModalTitle}>Başlangıç Tarihi</Text>
                                <DateTimePicker
                                    value={startDate}
                                    mode="date"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    textColor="#000000"
                                    themeVariant="light"
                                    onChange={(event, selectedDate) => {
                                        if (Platform.OS === 'android') setShowStartDate(false);
                                        if (selectedDate) setStartDate(selectedDate);
                                    }}
                                />
                                {Platform.OS === 'ios' && (
                                    <TouchableOpacity style={styles.pickerDoneBtn} onPress={() => setShowStartDate(false)}>
                                        <Text style={styles.pickerDoneBtnText}>Tamam</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    </RNModal>

                    <RNModal visible={showEndDate} transparent animationType="slide">
                        <View style={styles.pickerModalOverlay}>
                            <View style={styles.pickerModalContent}>
                                <Text style={styles.pickerModalTitle}>Bitiş Tarihi</Text>
                                <DateTimePicker
                                    value={endDate}
                                    mode="date"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    textColor="#000000"
                                    themeVariant="light"
                                    onChange={(event, selectedDate) => {
                                        if (Platform.OS === 'android') setShowEndDate(false);
                                        if (selectedDate) setEndDate(selectedDate);
                                    }}
                                />
                                {Platform.OS === 'ios' && (
                                    <TouchableOpacity style={styles.pickerDoneBtn} onPress={() => setShowEndDate(false)}>
                                        <Text style={styles.pickerDoneBtnText}>Tamam</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    </RNModal>

                    <RNModal visible={showTime} transparent animationType="slide">
                        <View style={styles.pickerModalOverlay}>
                            <View style={styles.pickerModalContent}>
                                <Text style={styles.pickerModalTitle}>Saat Seçin</Text>
                                <DateTimePicker
                                    value={startTime}
                                    mode="time"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    textColor="#000000"
                                    themeVariant="light"
                                    onChange={(event, selectedDate) => {
                                        if (Platform.OS === 'android') setShowTime(false);
                                        if (selectedDate) setStartTime(selectedDate);
                                    }}
                                />
                                {Platform.OS === 'ios' && (
                                    <TouchableOpacity style={styles.pickerDoneBtn} onPress={() => setShowTime(false)}>
                                        <Text style={styles.pickerDoneBtnText}>Tamam</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    </RNModal>

                    <RNModal visible={showTeamsPicker} transparent animationType="fade">
                        <View style={styles.modalOverlay}>
                            <View style={styles.modalContent}>
                                <Text style={styles.modalTitle}>Takım Sayısı Seçin</Text>
                                {['4', '8', '16', '32'].map(num => (
                                    <TouchableOpacity key={num} style={styles.modalOption} onPress={() => {
                                        setMaxTeams(num);
                                        setShowTeamsPicker(false);
                                    }}>
                                        <Text style={styles.modalOptionText}>{num} Takım</Text>
                                    </TouchableOpacity>
                                ))}
                                <TouchableOpacity style={[styles.modalOption, {backgroundColor: '#f5f5f5', marginTop: 10}]} onPress={() => setShowTeamsPicker(false)}>
                                    <Text style={[styles.modalOptionText, {color: Colors.danger}]}>İptal</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </RNModal>

                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20, backgroundColor: Colors.dark },
    backButton: { padding: 5 },
    headerTitle: { color: Colors.white, fontSize: 18, fontWeight: 'bold' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { flex: 1, padding: 20 },
    
    section: { marginBottom: 30 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, marginLeft: 10 },
    
    formCard: { backgroundColor: 'white', padding: 20, borderRadius: 15, elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: {width: 0, height: 2} },
    label: { fontSize: 14, color: Colors.secondary, marginBottom: 5, fontWeight: '500' },
    input: { backgroundColor: '#f5f5f5', borderRadius: 10, padding: 12, marginBottom: 15, color: Colors.dark },
    pickerButton: { backgroundColor: '#f5f5f5', borderRadius: 10, padding: 12, marginBottom: 15, alignItems: 'center' },
    pickerButtonText: { color: Colors.dark, fontWeight: '600', fontSize: 15 },
    
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    col: { flex: 0.48 },
    submitBtn: { backgroundColor: Colors.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
    submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

    emptyText: { color: Colors.secondary, fontStyle: 'italic', textAlign: 'center', marginTop: 20 },
    
    tournamentCard: { backgroundColor: 'white', padding: 20, borderRadius: 15, marginBottom: 15, elevation: 2, borderLeftWidth: 5, borderLeftColor: Colors.secondary },
    tHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    tName: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, flex: 1 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
    badgeDraft: { backgroundColor: '#FFA500' },
    badgeOngoing: { backgroundColor: Colors.success },
    statusText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
    tInfo: { fontSize: 14, color: Colors.secondary, marginBottom: 5 },
    
    startBtn: { backgroundColor: Colors.dark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 10, marginTop: 15 },
    startBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: 'white', width: '80%', padding: 20, borderRadius: 20 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, textAlign: 'center', marginBottom: 20 },
    modalOption: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', alignItems: 'center' },
    modalOptionText: { fontSize: 16, fontWeight: '600', color: Colors.dark },

    pickerModalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    pickerModalContent: { backgroundColor: 'white', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, alignItems: 'center' },
    pickerModalTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.dark, marginBottom: 15 },
    pickerDoneBtn: { marginTop: 15, backgroundColor: Colors.primary, paddingHorizontal: 40, paddingVertical: 12, borderRadius: 10 },
    pickerDoneBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
