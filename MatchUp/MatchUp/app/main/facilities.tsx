import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput, StyleSheet } from 'react-native';
import { Calendar, Plus, Settings, Trash2, MapPin, Clock, Users } from 'lucide-react-native';
import Colors from '../../src/constants/Colors';
import Sizing from '../../src/constants/Sizing';
import { getFacilityByUser, createAvailabilitySlot, deleteAvailabilitySlot, getAvailabilitySlots } from '../../src/api/teamApi';
import { createTournament } from '../../src/api/matchApi';
import { getTournaments } from '../../src/api/matchApi';

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export default function FacilitiesScreen() {
    const [facility, setFacility] = useState<any>(null);
    const [availabilitySlots, setAvailabilitySlots] = useState<any[]>([]);
    const [tournaments, setTournaments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('facility'); // 'facility', 'availability', 'tournaments'
    
    // Modal states
    const [showSlotModal, setShowSlotModal] = useState(false);
    const [showTournamentModal, setShowTournamentModal] = useState(false);
    const [newSlot, setNewSlot] = useState({ dayOfWeek: 0, startTime: '09:00', endTime: '22:00' });
    const [newTournament, setNewTournament] = useState({
        name: '',
        description: '',
        tournamentDate: new Date().toISOString().split('T')[0],
        startTime: '10:00',
        maxTeams: 8,
        entryFee: 0,
        prizePool: 0
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const facilityData = await getFacilityByUser();
            setFacility(facilityData);
            
            if (facilityData?.id) {
                const [slotsData, tournamentsData] = await Promise.all([
                    getAvailabilitySlots(facilityData.id),
                    getTournaments(facilityData.id)
                ]);
                setAvailabilitySlots(slotsData || []);
                setTournaments(tournamentsData || []);
            }
        } catch (error: any) {
            Alert.alert('Hata', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSlot = async () => {
        try {
            if (!facility?.id) return;
            await createAvailabilitySlot({
                facilityId: facility.id,
                dayOfWeek: newSlot.dayOfWeek,
                startTime: newSlot.startTime,
                endTime: newSlot.endTime
            });
            setShowSlotModal(false);
            setNewSlot({ dayOfWeek: 0, startTime: '09:00', endTime: '22:00' });
            await loadData();
            Alert.alert('Başarılı', 'Zaman slotu eklendi');
        } catch (error: any) {
            Alert.alert('Hata', error.message);
        }
    };

    const handleDeleteSlot = async (slotId: number) => {
        try {
            await deleteAvailabilitySlot(slotId);
            await loadData();
            Alert.alert('Başarılı', 'Zaman slotu silindi');
        } catch (error: any) {
            Alert.alert('Hata', error.message);
        }
    };

    const handleCreateTournament = async () => {
        try {
            if (!facility?.id || !newTournament.name) {
                Alert.alert('Hata', 'Lütfen turnuva adını girin');
                return;
            }
            await createTournament({
                facilityId: facility.id,
                name: newTournament.name,
                description: newTournament.description,
                tournamentDate: newTournament.tournamentDate,
                startTime: newTournament.startTime,
                maxTeams: newTournament.maxTeams,
                entryFee: newTournament.entryFee || 0,
                prizePool: newTournament.prizePool || 0
            });
            setShowTournamentModal(false);
            setNewTournament({
                name: '',
                description: '',
                tournamentDate: new Date().toISOString().split('T')[0],
                startTime: '10:00',
                maxTeams: 8,
                entryFee: 0,
                prizePool: 0
            });
            await loadData();
            Alert.alert('Başarılı', 'Turnuva oluşturuldu');
        } catch (error: any) {
            Alert.alert('Hata', error.message);
        }
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (!facility) {
        return (
            <View style={styles.container}>
                <Text style={styles.noDataText}>Tesisi Yönetmek İçin Halı Saha Oluşturun</Text>
                <TouchableOpacity style={styles.button}>
                    <Text style={styles.buttonText}>Halı Saha Oluştur</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Tab Navigation */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'facility' && styles.activeTab]}
                    onPress={() => setActiveTab('facility')}
                >
                    <Settings size={20} color={activeTab === 'facility' ? Colors.white : Colors.textSecondary} />
                    <Text style={[styles.tabText, activeTab === 'facility' && styles.activeTabText]}>Tesim</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'availability' && styles.activeTab]}
                    onPress={() => setActiveTab('availability')}
                >
                    <Calendar size={20} color={activeTab === 'availability' ? Colors.white : Colors.textSecondary} />
                    <Text style={[styles.tabText, activeTab === 'availability' && styles.activeTabText]}>Zaman</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'tournaments' && styles.activeTab]}
                    onPress={() => setActiveTab('tournaments')}
                >
                    <Users size={20} color={activeTab === 'tournaments' ? Colors.white : Colors.textSecondary} />
                    <Text style={[styles.tabText, activeTab === 'tournaments' && styles.activeTabText]}>Turnuva</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* FACILITY TAB */}
                {activeTab === 'facility' && (
                    <View>
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>{facility.name}</Text>
                            <View style={styles.facilityDetail}>
                                <MapPin size={16} color={Colors.primary} />
                                <Text style={styles.facilityText}>{facility.location}</Text>
                            </View>
                            <View style={styles.facilityDetail}>
                                <Text style={styles.facilityLabel}>Adres:</Text>
                                <Text style={styles.facilityText}>{facility.address}</Text>
                            </View>
                            {facility.capacity && (
                                <View style={styles.facilityDetail}>
                                    <Users size={16} color={Colors.primary} />
                                    <Text style={styles.facilityText}>Kapasite: {facility.capacity} kişi</Text>
                                </View>
                            )}
                            {facility.pricePerHour && (
                                <View style={styles.facilityDetail}>
                                    <Text style={styles.facilityLabel}>Saatlik Ücret:</Text>
                                    <Text style={styles.facilityText}>₺{facility.pricePerHour}/saat</Text>
                                </View>
                            )}
                            {facility.description && (
                                <View style={styles.facilityDetail}>
                                    <Text style={styles.facilityLabel}>Açıklama:</Text>
                                    <Text style={styles.facilityText}>{facility.description}</Text>
                                </View>
                            )}
                            <View style={styles.buttonGroup}>
                                <TouchableOpacity style={styles.button}>
                                    <Text style={styles.buttonText}>Düzenle</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.button, styles.dangerButton]}>
                                    <Text style={styles.dangerButtonText}>Sil</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}

                {/* AVAILABILITY TAB */}
                {activeTab === 'availability' && (
                    <View>
                        <TouchableOpacity
                            style={styles.addButton}
                            onPress={() => setShowSlotModal(true)}
                        >
                            <Plus size={20} color={Colors.white} />
                            <Text style={styles.addButtonText}>Zaman Slotu Ekle</Text>
                        </TouchableOpacity>

                        {availabilitySlots.length === 0 ? (
                            <Text style={styles.noDataText}>Henüz zaman slotu eklenmedi</Text>
                        ) : (
                            <View>
                                {availabilitySlots.map((slot: any) => (
                                    <View key={slot.id} style={styles.slotCard}>
                                        <View style={styles.slotInfo}>
                                            <Text style={styles.slotDay}>{DAYS[slot.dayOfWeek]}</Text>
                                            <View style={styles.slotTime}>
                                                <Clock size={14} color={Colors.primary} />
                                                <Text style={styles.slotTimeText}>
                                                    {slot.startTime} - {slot.endTime}
                                                </Text>
                                            </View>
                                        </View>
                                        <TouchableOpacity
                                            onPress={() => handleDeleteSlot(slot.id)}
                                            style={styles.deleteButton}
                                        >
                                            <Trash2 size={18} color={Colors.danger} />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                )}

                {/* TOURNAMENTS TAB */}
                {activeTab === 'tournaments' && (
                    <View>
                        <TouchableOpacity
                            style={styles.addButton}
                            onPress={() => setShowTournamentModal(true)}
                        >
                            <Plus size={20} color={Colors.white} />
                            <Text style={styles.addButtonText}>Turnuva Oluştur</Text>
                        </TouchableOpacity>

                        {tournaments.length === 0 ? (
                            <Text style={styles.noDataText}>Henüz turnuva oluşturulmadı</Text>
                        ) : (
                            <View>
                                {tournaments.map((tournament: any) => (
                                    <View key={tournament.id} style={styles.tournamentCard}>
                                        <View style={styles.tournamentHeader}>
                                            <Text style={styles.tournamentName}>{tournament.name}</Text>
                                            <Text style={styles.tournamentStatus}>{tournament.status}</Text>
                                        </View>
                                        {tournament.description && (
                                            <Text style={styles.tournamentDescription}>{tournament.description}</Text>
                                        )}
                                        <View style={styles.tournamentDetails}>
                                            <View style={styles.detailItem}>
                                                <Calendar size={14} color={Colors.primary} />
                                                <Text style={styles.detailText}>{tournament.tournamentDate}</Text>
                                            </View>
                                            <View style={styles.detailItem}>
                                                <Clock size={14} color={Colors.primary} />
                                                <Text style={styles.detailText}>{tournament.startTime}</Text>
                                            </View>
                                            <View style={styles.detailItem}>
                                                <Users size={14} color={Colors.primary} />
                                                <Text style={styles.detailText}>{tournament.maxTeams} takım</Text>
                                            </View>
                                        </View>
                                        {tournament.entryFee > 0 && (
                                            <Text style={styles.entryFee}>Kayıt Ücreti: ₺{tournament.entryFee}</Text>
                                        )}
                                        <View style={styles.tournamentActions}>
                                            <TouchableOpacity style={styles.actionButton}>
                                                <Text style={styles.actionButtonText}>Detaylar</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={[styles.actionButton, styles.dangerButton]}>
                                                <Text style={styles.dangerButtonText}>Sil</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                )}
            </ScrollView>

            {/* Add Availability Slot Modal */}
            <Modal visible={showSlotModal} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Zaman Slotu Ekle</Text>
                        
                        <Text style={styles.modalLabel}>Gün Seçin</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daySelector}>
                            {DAYS.map((day, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={[
                                        styles.dayButton,
                                        newSlot.dayOfWeek === index && styles.dayButtonActive
                                    ]}
                                    onPress={() => setNewSlot({ ...newSlot, dayOfWeek: index })}
                                >
                                    <Text style={[
                                        styles.dayButtonText,
                                        newSlot.dayOfWeek === index && styles.dayButtonActiveText
                                    ]}>
                                        {day.slice(0, 3)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <Text style={styles.modalLabel}>Başlangıç Saati</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="09:00"
                            value={newSlot.startTime}
                            onChangeText={(text) => setNewSlot({ ...newSlot, startTime: text })}
                            placeholderTextColor={Colors.textSecondary}
                        />

                        <Text style={styles.modalLabel}>Bitiş Saati</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="22:00"
                            value={newSlot.endTime}
                            onChangeText={(text) => setNewSlot({ ...newSlot, endTime: text })}
                            placeholderTextColor={Colors.textSecondary}
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.button, styles.modalButton]}
                                onPress={handleAddSlot}
                            >
                                <Text style={styles.buttonText}>Ekle</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton, styles.modalButton]}
                                onPress={() => setShowSlotModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>İptal</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Create Tournament Modal */}
            <Modal visible={showTournamentModal} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Turnuva Oluştur</Text>
                        
                        <Text style={styles.modalLabel}>Turnuva Adı *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Cumartesi Turnuvası"
                            value={newTournament.name}
                            onChangeText={(text) => setNewTournament({ ...newTournament, name: text })}
                            placeholderTextColor={Colors.textSecondary}
                        />

                        <Text style={styles.modalLabel}>Açıklama</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Turnuva açıklaması..."
                            value={newTournament.description}
                            onChangeText={(text) => setNewTournament({ ...newTournament, description: text })}
                            placeholderTextColor={Colors.textSecondary}
                            multiline
                        />

                        <Text style={styles.modalLabel}>Tarih</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="YYYY-MM-DD"
                            value={newTournament.tournamentDate}
                            onChangeText={(text) => setNewTournament({ ...newTournament, tournamentDate: text })}
                            placeholderTextColor={Colors.textSecondary}
                        />

                        <Text style={styles.modalLabel}>Başlangıç Saati</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="10:00"
                            value={newTournament.startTime}
                            onChangeText={(text) => setNewTournament({ ...newTournament, startTime: text })}
                            placeholderTextColor={Colors.textSecondary}
                        />

                        <View style={styles.row}>
                            <View style={styles.halfInput}>
                                <Text style={styles.modalLabel}>Maks Takım</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="8"
                                    value={String(newTournament.maxTeams)}
                                    onChangeText={(text) => setNewTournament({ ...newTournament, maxTeams: parseInt(text) || 8 })}
                                    placeholderTextColor={Colors.textSecondary}
                                    keyboardType="numeric"
                                />
                            </View>
                            <View style={styles.halfInput}>
                                <Text style={styles.modalLabel}>Kayıt Ücreti (₺)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="0"
                                    value={String(newTournament.entryFee)}
                                    onChangeText={(text) => setNewTournament({ ...newTournament, entryFee: parseInt(text) || 0 })}
                                    placeholderTextColor={Colors.textSecondary}
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>

                        <Text style={styles.modalLabel}>Ödül Havuzu (₺)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            value={String(newTournament.prizePool)}
                            onChangeText={(text) => setNewTournament({ ...newTournament, prizePool: parseInt(text) || 0 })}
                            placeholderTextColor={Colors.textSecondary}
                            keyboardType="numeric"
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.button, styles.modalButton]}
                                onPress={handleCreateTournament}
                            >
                                <Text style={styles.buttonText}>Oluştur</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton, styles.modalButton]}
                                onPress={() => setShowTournamentModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>İptal</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        paddingTop: Sizing.padding,
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: Colors.card,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        gap: 6,
    },
    activeTab: {
        backgroundColor: Colors.primary,
    },
    tabText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    activeTabText: {
        color: Colors.white,
    },
    content: {
        flex: 1,
        padding: Sizing.padding,
    },
    card: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: Sizing.padding,
        marginBottom: Sizing.padding,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 12,
    },
    facilityDetail: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 8,
        gap: 8,
    },
    facilityLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    facilityText: {
        fontSize: 13,
        color: Colors.text,
        flex: 1,
    },
    buttonGroup: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 16,
    },
    button: {
        flex: 1,
        backgroundColor: Colors.primary,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 14,
    },
    dangerButton: {
        backgroundColor: Colors.danger,
    },
    dangerButtonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 14,
    },
    addButton: {
        flexDirection: 'row',
        backgroundColor: Colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 16,
    },
    addButtonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 14,
    },
    slotCard: {
        backgroundColor: Colors.card,
        borderRadius: 10,
        padding: 12,
        marginBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    slotInfo: {
        flex: 1,
    },
    slotDay: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 6,
    },
    slotTime: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    slotTimeText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    deleteButton: {
        padding: 8,
    },
    tournamentCard: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    tournamentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    tournamentName: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
        flex: 1,
    },
    tournamentStatus: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.primary,
        backgroundColor: Colors.background,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    tournamentDescription: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 10,
    },
    tournamentDetails: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 10,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    detailText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    entryFee: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.primary,
        marginBottom: 10,
    },
    tournamentActions: {
        flexDirection: 'row',
        gap: 10,
    },
    actionButton: {
        flex: 1,
        backgroundColor: Colors.primary,
        paddingVertical: 8,
        borderRadius: 6,
        alignItems: 'center',
    },
    actionButtonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 12,
    },
    noDataText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginVertical: 32,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.card,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: Sizing.padding,
        paddingBottom: 40,
        maxHeight: '85%',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 20,
        textAlign: 'center',
    },
    modalLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginBottom: 8,
        marginTop: 12,
    },
    input: {
        backgroundColor: Colors.background,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: Colors.text,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    daySelector: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    dayButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 6,
        backgroundColor: Colors.background,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    dayButtonActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    dayButtonText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    dayButtonActiveText: {
        color: Colors.white,
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    halfInput: {
        flex: 1,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 20,
    },
    modalButton: {
        flex: 1,
    },
    cancelButton: {
        backgroundColor: Colors.textSecondary,
    },
    cancelButtonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 14,
    },
});
