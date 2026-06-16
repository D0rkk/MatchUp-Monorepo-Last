import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator, Alert, Modal, TextInput, Platform, KeyboardAvoidingView, Image, Linking } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import { PlusCircle, CalendarCheck, ShieldAlert, MapPin, X, Calendar, Clock, Trash2, Swords, Edit, Trophy, MessageCircle, Star, Zap, Activity } from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';
import { getMatches, createMatch, deleteMatch, joinMatch, updateMatchScore } from '../../src/api/matchApi';
import { selectMotm, getMatchActions } from '../../src/api/matchApi'; 
import { getTeams, rateTeam, getTeamLineupData} from '../../src/api/teamApi';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter, useLocalSearchParams } from 'expo-router';

const ScheduleScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors, isDark);
  const { user } = useAuth();
  const router = useRouter(); 
  
  const params = useLocalSearchParams();
  const { fromMap, pickedLat, pickedLng } = params;

  const [matches, setMatches] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [scoreModalVisible, setScoreModalVisible] = useState(false);

  // =============================================
  // MODAL ZİNCİR STATE MAKİNESİ
  // 'idle' → 'rating' → 'motm' → 'done'
  // =============================================
  type FlowState = 'idle' | 'rating' | 'motm' | 'done';
  const [flowState, setFlowState] = useState<FlowState>('idle');

  // Aktif maç bilgileri (tüm zincir boyunca aynı kalır)
  const [activeMatchId, setActiveMatchId] = useState<number | null>(null);
  const [activeMyTeamId, setActiveMyTeamId] = useState<number | null>(null);
  const [activeOpponentId, setActiveOpponentId] = useState<number | null>(null);
  const [activeOpponentName, setActiveOpponentName] = useState<string>('');

  // Rating state
  const [fairPlayRating, setFairPlayRating] = useState<number>(5);
  const [qualityRating, setQualityRating] = useState<number>(3);

  // MOTM state
  const [myTeamMembers, setMyTeamMembers] = useState<any[]>([]);
  const [selectedMotmId, setSelectedMotmId] = useState<number | null>(null);
  const [isMotmLoading, setIsMotmLoading] = useState(false);

  const rateModalVisible = flowState === 'rating';
  const motmModalVisible = flowState === 'motm';
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [matchActions, setMatchActions] = useState<Record<number, any>>({});
  
  // Maç Detayı Modal State
  const [matchDetailModalVisible, setMatchDetailModalVisible] = useState(false);
  const [selectedMatchDetail, setSelectedMatchDetail] = useState<any>(null);

  const { openModal, facilityId, facilityName, facilityLat, facilityLng, bookDate, bookTime } = useLocalSearchParams();

    // Check if we came from Facility page
    useEffect(() => {
        if (openModal === 'true' && facilityName && bookDate && bookTime) {
            setModalVisible(true);
            setLocationInput(facilityName as string);
            
            // Set date and time
            const dateObj = new Date(bookDate as string);
            const [hours, minutes] = (bookTime as string).split(':');
            dateObj.setHours(parseInt(hours, 10));
            dateObj.setMinutes(parseInt(minutes, 10));
            
            setDate(dateObj);
            
            // Set real coordinates from the facility if available, else fallback
            if (facilityLat && facilityLng) {
                setSelectedCoordinates({ 
                    lat: parseFloat(facilityLat as string), 
                    lng: parseFloat(facilityLng as string) 
                });
            } else {
                setSelectedCoordinates({ lat: 39.6484, lng: 27.8826 });
            }
        }
    }, [openModal, facilityId, facilityName, facilityLat, facilityLng, bookDate, bookTime]);

    const [locationInput, setLocationInput] = useState('');
    const [selectedCoordinates, setSelectedCoordinates] = useState<{lat: number, lng: number} | null>(null);

  // MODAL AÇILINCA USER'IN TAKIMINI OTOMATIK AL
  const [autoSelectedTeamId, setAutoSelectedTeamId] = useState<number | null>(null);
  const [autoSelectedTeamName, setAutoSelectedTeamName] = useState<string>('');

  const [scoreHome, setScoreHome] = useState('');
  const [scoreAway, setScoreAway] = useState('');

  const [date, setDate] = useState(new Date()); 
  const [showDatePicker, setShowDatePicker] = useState(false); 
  const [showTimePicker, setShowTimePicker] = useState(false); 

  useEffect(() => {
    if (fromMap === 'true' && pickedLat && pickedLng) {
        setModalVisible(true);
        setSelectedCoordinates({
            lat: Number(pickedLat),
            lng: Number(pickedLng)
        });
    }
  }, [fromMap, pickedLat, pickedLng]);

  // MODAL AÇILINCA USER'IN TAKIMINI OTOMATIK AL
  useEffect(() => {
    if (modalVisible) {
        // User'ın kaptain olduğu takımı bul
        const userTeam = teams.find(t => t.captain_id === user?.id);
        if (userTeam) {
            setAutoSelectedTeamId(userTeam.id);
            setAutoSelectedTeamName(userTeam.name);
        }
    }
  }, [modalVisible, teams, user]);

  const fetchData = async () => {
      try {
          const matchesData = await getMatches();
          const teamsData = await getTeams();
          setMatches(matchesData);
          setTeams(teamsData);

          // Bitmiş maçlar için kalan aksiyonları kontrol et
          const finishedMatches = matchesData.filter((m: any) => m.status === 'finished');
          const actionsMap: Record<number, any> = {};
          for (const fm of finishedMatches) {
              try {
                  const actions = await getMatchActions(fm.id);
                  actionsMap[fm.id] = actions;
              } catch (_) {}
          }
          setMatchActions(actionsMap);
      } catch (error) {
          console.error(error);
      } finally {
          setLoading(false);
          setRefreshing(false);
      }
  };

  useEffect(() => {
      fetchData();
  }, []);

  const handleJoinMatch = (matchId: number) => {
      Alert.alert("Rakip Ol", "Bu takıma rakip olmak istiyor musunuz?", [
          { text: "Vazgeç", style: "cancel" },
          { text: "Evet", onPress: async () => {
              try { await joinMatch(matchId); Alert.alert("Başarılı", "Eşleşme sağlandı!"); fetchData(); } 
              catch (e: any) { Alert.alert("Hata", e.message); }
          }}
      ]);
  };

  const handleDeleteMatch = (matchId: number) => {
      Alert.alert("Sil", "İlanı kaldırmak istediğinize emin misiniz?", [
          { text: "Vazgeç", style: "cancel" },
          { text: "Sil", style: "destructive", onPress: async () => {
              try { await deleteMatch(matchId); fetchData(); } 
              catch (e: any) { Alert.alert("Hata", e.message); }
          }}
      ]);
  };

  // AKIŞ SIFIRLA (hata veya tamamlanma durumunda)
  const resetFlow = () => {
      setFlowState('idle');
      setActiveMatchId(null);
      setActiveMyTeamId(null);
      setActiveOpponentId(null);
      setActiveOpponentName('');
      setMyTeamMembers([]);
      setSelectedMotmId(null);
      setFairPlayRating(5);
      setQualityRating(3);
  };

  // MOTM VERİSİ ÇEK (hem zincirden hem tek butondan çağrılabilir)
  const loadMotmMembers = async (myTeamId: number) => {
      setIsMotmLoading(true);
      try {
          const teamData = await getTeamLineupData(myTeamId);
          const safeMembers = teamData.members || [];
          const activeMembers = safeMembers.filter(
              (m: any) => m.status === 'approved' || String(m.id) === String(teamData.captain_id)
          );
          setMyTeamMembers(activeMembers);
      } catch (error) {
          console.error('MOTM verisi çekilemedi:', error);
          Alert.alert('Hata', 'Takım oyuncuları getirilemedi.');
          resetFlow();
      } finally {
          setIsMotmLoading(false);
      }
  };

  // =============================================
  // ZİNCİR ADIM 1: Skor Giriş Modalını Aç
  // =============================================
  const openScoreModal = (matchId: number, opponentId: number | null, opponentName: string, myTeamId: number | null) => {
      setSelectedMatchId(matchId);
      setActiveMatchId(matchId);
      setActiveMyTeamId(myTeamId);
      setActiveOpponentId(opponentId);
      setActiveOpponentName(opponentName);
      setScoreHome('');
      setScoreAway('');
      setScoreModalVisible(true);
  };

  // =============================================
  // ZİNCİR ADIM 2: Skoru Kaydet → Zinciri Başlat
  // =============================================
  const handleSaveScore = async () => {
      if (!scoreHome || !scoreAway || !selectedMatchId) {
          return Alert.alert('Hata', 'Skorları giriniz.');
      }
      try {
          const result = await updateMatchScore(selectedMatchId, parseInt(scoreHome), parseInt(scoreAway));

          // Önce skor modalını kapat
          setScoreModalVisible(false);

          if (result?.matchStatus === 'finished') {
              // Maç tescil edildi → Bildirimler üzerinden değerlendirme akışı başlayacak
              Alert.alert('✅ Tescillendi!', result?.message + '\n\nRakibi değerlendirmek ve Maçın Yıldızını seçmek için bildirimlerinizi kontrol edin.');
              fetchData();
              resetFlow();
          } else {
              // Maç henüz tescil edilmedi (rakip kaptan da girmeli)
              Alert.alert('⏳ Kaydedildi', result?.message || 'Skor gönderildi. Rakip de girince tescil edilecek.');
              fetchData();
              resetFlow();
          }

      } catch (e: any) {
          Alert.alert('Hata', e.message);
      }
  };

  // =============================================
  // ZİNCİR ADIM 3: FairPlay Değerlendirmesini Gönder → MOTM'ye Geç
  // =============================================
  const handleSubmitRating = async () => {
      if (!activeOpponentId || !activeMatchId) return;

      try {
          await rateTeam(activeOpponentId, fairPlayRating, qualityRating, activeMatchId);
          Alert.alert('Tamamlandı', 'Değerlendirme kaydedildi! ✅');
          fetchData();
          resetFlow();
      } catch (e: any) {
          Alert.alert('Hata', e.message || 'Değerlendirme yapılamadı.');
      }
  };

  // =============================================
  // ZİNCİR ADIM 4: MOTM Seç ve Akışı Tamamla
  // =============================================
  const handleSubmitMotm = async () => {
      if (!activeMatchId || !selectedMotmId) {
          return Alert.alert('Uyarı', 'Lütfen bir oyuncu seçin.');
      }

      try {
          await selectMotm(activeMatchId, selectedMotmId);
          setFlowState('idle');
          Alert.alert('🌟 Efsanevi!', 'Maçın Yıldızı kaydedildi!');
          resetFlow();
          fetchData();
      } catch (error: any) {
          Alert.alert('Hata', error.message || 'Seçim yapılamadı.');
      }
  };

  // Maç kartındaki MOTM butonundan direkt açmak için (zincir dışı)
  const openMotmModal = async (matchId: number, myTeamId: number) => {
      setActiveMatchId(matchId);
      setActiveMyTeamId(myTeamId);
      setSelectedMotmId(null);
      setIsMotmLoading(true);
      setFlowState('motm');
      loadMotmMembers(myTeamId);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
      if (Platform.OS === 'android') setShowDatePicker(false);
      if (selectedDate) setDate(new Date(date.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())));
  };
  const onTimeChange = (event: any, selectedDate?: Date) => {
      if (Platform.OS === 'android') setShowTimePicker(false);
      if (selectedDate) setDate(new Date(date.setHours(selectedDate.getHours(), selectedDate.getMinutes())));
  };
  const formatDateTimeForBackend = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:00`;
  const formatDateDisplay = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const formatTimeDisplay = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const formatServerDate = (d: string) => { const date = new Date(d); return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };

  const handleCreateMatch = async () => {
      if (!autoSelectedTeamId || !locationInput) return Alert.alert("Hata", "Lütfen saha adını giriniz. Takımınız otomatik seçildi.");
      if (!selectedCoordinates) return Alert.alert("Konum Eksik", "Lütfen harita üzerinden bir konum seçin.");
      try {
          await createMatch({ homeTeamId: autoSelectedTeamId, date: formatDateTimeForBackend(date), location: locationInput, latitude: selectedCoordinates.lat, longitude: selectedCoordinates.lng });
          Alert.alert("Başarılı", "Maç ilanı oluşturuldu!");
          setModalVisible(false); 
          setLocationInput(''); 
          setAutoSelectedTeamId(null);
          setAutoSelectedTeamName('');
          setSelectedCoordinates(null); 
          fetchData();
      } catch (e: any) { Alert.alert("Hata", e.message); }
  };

  return (
    <View style={{flex: 1}}>
        <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true); fetchData();}} />}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Maç Planlaması</Text>
                <TouchableOpacity style={styles.createButton} onPress={() => setModalVisible(true)}>
                    <PlusCircle size={20} color={colors.white} style={{ marginRight: 5 }} />
                    <Text style={styles.createButtonText}>Yeni Maç Planla</Text>
                </TouchableOpacity>
            </View>
            
            <Text style={styles.sectionTitle}>Maç Fikstürü</Text>

            {loading ? <ActivityIndicator size="large" color={colors.primary} style={{marginTop: 20}} /> : 
             matches.length === 0 ? <Text style={styles.emptyText}>Henüz maç yok.</Text> : (
                matches.map(match => {
                    // API uyuşmazlığını engellemek için snake_case ve camelCase güvenceye alıyoruz
                    const homeTeamId = match.home_team_id || match.homeTeamId;
                    const awayTeamId = match.away_team_id || match.awayTeamId;
                    const homeCaptainId = match.home_captain_id || match.homeCaptainId;
                    const awayCaptainId = match.away_captain_id || match.awayCaptainId;
                    const homeTeamName = match.home_team_name || match.homeTeamName || '?';
                    const awayTeamName = match.away_team_name || match.awayTeamName || '?';
                    const createdBy = match.created_by || match.createdBy;

                    const isMyMatch = user && String(createdBy) === String(user.id);
                    const amICaptain = user && (String(homeCaptainId) === String(user.id) || String(awayCaptainId) === String(user.id));
                    
                    const isFinished = match.status === 'finished';
                    const isScheduled = match.status === 'scheduled';
                    
                    let opponentTeamId: number | null = null;
                    let opponentTeamName = "";
                    let myTeamId: number | null = null; 
                    
                    if (amICaptain && awayTeamId) {
                        if (String(homeCaptainId) === String(user.id)) {
                            opponentTeamId = awayTeamId;
                            opponentTeamName = awayTeamName;
                            myTeamId = homeTeamId;
                        } else {
                            opponentTeamId = homeTeamId;
                            opponentTeamName = homeTeamName;
                            myTeamId = awayTeamId;
                        }
                    }

                    return (
                        <View 
                            key={match.id} 
                            style={[
                                styles.matchCard, 
                                isFinished ? styles.cardFinished : (isScheduled ? styles.cardConfirmed : styles.cardPending)
                            ]}
                        >
                            <TouchableOpacity style={{flex: 1, flexDirection: 'row', alignItems: 'center'}} onPress={() => {
                                setSelectedMatchDetail({ ...match, amICaptain, opponentTeamId, opponentTeamName, myTeamId, isFinished, isScheduled, homeTeamName, awayTeamName, isMyMatch });
                                setMatchDetailModalVisible(true);
                            }}>
                                <View>
                                    {isFinished ? <Trophy size={30} color={colors.warning} /> :
                                     isScheduled ? <CalendarCheck size={30} color={colors.success} /> : 
                                     <ShieldAlert size={30} color={colors.warning} />}
                                </View>
                                
                                <View style={styles.matchInfo}>
                                    <Text style={styles.matchOpponent}>
                                        {homeTeamName} vs {awayTeamName}
                                    </Text>
                                    
                                    {isFinished ? (
                                        <Text style={styles.scoreText}>
                                            {match.score_home} - {match.score_away}
                                        </Text>
                                    ) : (
                                        <View style={styles.detailRow}>
                                            <Text style={styles.matchDetail}>{formatServerDate(match.date)}</Text>
                                        </View>
                                    )}

                                    {!isFinished && (
                                        <View style={[styles.detailRow, { justifyContent: 'space-between', paddingRight: 10, marginTop: 8 }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                                <MapPin size={14} color={colors.secondary} />
                                                <Text style={[styles.matchDetail, {marginLeft: 4, flex: 1}]} numberOfLines={1}>
                                                    {match.location}
                                                </Text>
                                            </View>
                                        </View>
                                    )}

                                    <Text style={[styles.matchStatus, !isFinished && !isScheduled && { color: colors.warning }]}>
                                        {isFinished ? 'Maç Bitti' : isScheduled ? 'Oynanacak' : 'Rakip Bekleniyor'}
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            <View style={styles.actionsContainer}>
                                {/* DÜZELTME: opponentTeamId null olsa bile butonu gösteriyoruz. */}
                                {isScheduled && amICaptain && (
                                    <TouchableOpacity style={styles.actionButton} onPress={() => openScoreModal(match.id, opponentTeamId, opponentTeamName, myTeamId)}>
                                        <Edit size={22} color={colors.primary} />
                                    </TouchableOpacity>
                                )}

                                {isMyMatch && !isFinished && (
                                    <TouchableOpacity style={styles.actionButton} onPress={() => handleDeleteMatch(match.id)}>
                                        <Trash2 size={20} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                )})
            )}
        </ScrollView>

        <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => { setModalVisible(false); setSelectedCoordinates(null); }}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
                <View style={[styles.modalView, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, maxHeight: '85%' }]}>
                    <View style={[styles.modalHeader, { paddingTop: 15, paddingBottom: 10 }]}>
                        <Text style={styles.modalTitle}>Maç İlanı Oluştur</Text>
                        <TouchableOpacity style={{ zIndex: 1000, padding: 10 }} onPress={() => { setModalVisible(false); setSelectedCoordinates(null); }}>
                            <X size={24} color={colors.dark} />
                        </TouchableOpacity>
                    </View>
                    
                    <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 20 }}>
                        {/* OTOMATIK TAKIMI GÖSTER */}
                        <View style={{ marginBottom: 20, backgroundColor: '#f0f9ff', padding: 15, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: colors.primary }}>
                            <Text style={{ fontSize: 13, color: colors.secondary, marginBottom: 5 }}>Ev Sahibi Takım (Otomatik)</Text>
                            <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.dark }}>{autoSelectedTeamName || 'Yükleniyor...'}</Text>
                        </View>

                        {/* TARİH SEÇİMİ */}
                        <Text style={styles.label}>Tarih</Text>
                        <TouchableOpacity 
                            style={[styles.datePickerButton, { marginBottom: 15 }]} 
                            onPress={() => setShowDatePicker(true)}
                        >
                            <Calendar size={20} color={colors.primary} />
                            <Text style={[styles.dateText, { color: colors.dark }]}>{formatDateDisplay(date)}</Text>
                        </TouchableOpacity>
                        {showDatePicker && <DateTimePicker value={date} mode="date" display="default" onChange={onDateChange} minimumDate={new Date()} />}

                        {/* SAAT SEÇİMİ */}
                        <Text style={styles.label}>Saat</Text>
                        <TouchableOpacity 
                            style={[styles.datePickerButton, { marginBottom: 20 }]} 
                            onPress={() => setShowTimePicker(true)}
                        >
                            <Clock size={20} color={colors.primary} />
                            <Text style={[styles.dateText, { color: colors.dark }]}>{formatTimeDisplay(date)}</Text>
                        </TouchableOpacity>
                        {showTimePicker && <DateTimePicker value={date} mode="time" display="default" onChange={onTimeChange} />}

                        {/* SAHA ADI */}
                        <Text style={styles.label}>Saha Adı</Text>
                        <TextInput 
                            style={[styles.input, { marginBottom: 20 }]} 
                            placeholder="Örn: Atatürk Mah. Çim Saha" 
                            value={locationInput} 
                            onChangeText={setLocationInput} 
                            placeholderTextColor={colors.secondary}
                        />

                        {/* KONUM SEÇİMİ */}
                        <Text style={styles.label}>Maç Yeri Konumu</Text>
                        <TouchableOpacity 
                            style={[styles.mapSelectButton, selectedCoordinates && { backgroundColor: '#d1fae5', borderColor: colors.success }]} 
                            onPress={() => {
                                setModalVisible(false);
                                router.push({ pathname: '/main/map', params: { isPicking: 'true' } } as any);
                            }}
                        >
                            <MapPin size={20} color={selectedCoordinates ? colors.success : colors.primary} style={{ marginRight: 10 }} />
                            <Text style={{ color: selectedCoordinates ? colors.success : colors.primary, fontWeight: 'bold', fontSize: 15 }}>
                                {selectedCoordinates ? '✓ Konum Seçildi' : '📍 Haritadan Seç'}
                            </Text>
                        </TouchableOpacity>

                        {/* YAYINLA BUTONU */}
                        <TouchableOpacity 
                            style={[styles.saveButton, { marginBottom: 30, marginTop: 20, opacity: autoSelectedTeamId && locationInput && selectedCoordinates ? 1 : 0.5 }]} 
                            onPress={handleCreateMatch}
                            disabled={!autoSelectedTeamId || !locationInput || !selectedCoordinates}
                        >
                            <Text style={styles.saveButtonText}>🚀 Maç İlanını Yayınla</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>

        <Modal animationType="fade" transparent={true} visible={scoreModalVisible} onRequestClose={() => setScoreModalVisible(false)}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
                <View style={[styles.modalView, { width: '80%' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Maç Sonucu</Text>
                        <TouchableOpacity onPress={() => setScoreModalVisible(false)}><X size={24} color={colors.dark} /></TouchableOpacity>
                    </View>
                    <View style={styles.scoreInputContainer}>
                        <View style={styles.scoreBox}>
                            <Text style={styles.scoreLabel}>Ev Sahibi</Text>
                            <TextInput style={styles.scoreInput} keyboardType="number-pad" placeholder="0" value={scoreHome} onChangeText={setScoreHome} />
                        </View>
                        <Text style={styles.scoreSeparator}>-</Text>
                        <View style={styles.scoreBox}>
                            <Text style={styles.scoreLabel}>Deplasman</Text>
                            <TextInput style={styles.scoreInput} keyboardType="number-pad" placeholder="0" value={scoreAway} onChangeText={setScoreAway} />
                        </View>
                    </View>
                    <TouchableOpacity style={[styles.saveButton, {backgroundColor: colors.primary}]} onPress={handleSaveScore}><Text style={styles.saveButtonText}>Skoru Kaydet ve Oylamaya Geç</Text></TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>

        {/* === RAKİBİ DEĞERLENDİR MODALI === */}
        <Modal animationType="fade" transparent={true} visible={rateModalVisible} onRequestClose={() => resetFlow()}>
            <View style={styles.modalOverlayCenter}>
                <View style={[styles.teamDetailsModalBox, { width: '90%' }]}>
                    <View style={styles.tdHeader}>
                        <Text style={styles.tdTitle}>⚖️ Rakibi Değerlendir</Text>
                        <TouchableOpacity onPress={() => resetFlow()}><X size={24} color={colors.dark} /></TouchableOpacity>
                    </View>
                    <Text style={{textAlign: 'center', fontSize: 15, color: colors.secondary, marginBottom: 20}}>
                        <Text style={{fontWeight: 'bold', color: colors.dark}}>{activeOpponentName || 'Rakip'}</Text> takımına karşı oynadığınız maç nasıldı?
                    </Text>

                    <View style={{backgroundColor: '#f9f9f9', padding: 15, borderRadius: 15, marginBottom: 15}}>
                        <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}>
                            <ShieldAlert size={18} color={colors.success} style={{marginRight: 5}} />
                            <Text style={{fontSize: 16, fontWeight: 'bold', color: colors.dark}}>Centilmenlik (Fair Play)</Text>
                        </View>
                        <View style={{flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 5}}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity key={star} onPress={() => setFairPlayRating(star)}>
                                    <Star size={35} color={star <= fairPlayRating ? colors.success : '#E5E7EB'} fill={star <= fairPlayRating ? colors.success : 'transparent'} style={{marginHorizontal: 4}} />
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={{textAlign: 'center', fontSize: 12, fontWeight: '600', marginTop: 5, color: colors.success}}>
                            {fairPlayRating === 5 ? 'Mükemmel, çok saygılılardı!' : fairPlayRating === 4 ? 'İyi, sportmence oynadılar.' : fairPlayRating === 3 ? 'Ortalama, sorunsuz maçtı.' : fairPlayRating === 2 ? 'Biraz gerginlik yaşandı.' : 'Saygısız davranışlar vardı.'}
                        </Text>
                    </View>

                    <View style={{backgroundColor: '#f9f9f9', padding: 15, borderRadius: 15, marginBottom: 15}}>
                        <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}>
                            <Zap size={18} color="#F59E0B" style={{marginRight: 5}} />
                            <Text style={{fontSize: 16, fontWeight: 'bold', color: colors.dark}}>Oyun Gücü ve Kalite</Text>
                        </View>
                        <View style={{flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 5}}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity key={star} onPress={() => setQualityRating(star)}>
                                    <Star size={35} color={star <= qualityRating ? '#F59E0B' : '#E5E7EB'} fill={star <= qualityRating ? '#F59E0B' : 'transparent'} style={{marginHorizontal: 4}} />
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={{textAlign: 'center', fontSize: 12, fontWeight: '600', marginTop: 5, color: '#F59E0B'}}>
                            {qualityRating === 5 ? 'İnanılmaz güçlü, profesyonel gibi!' : qualityRating === 4 ? 'İyi ve kaliteli bir takım.' : qualityRating === 3 ? 'Ortalama, dengeli bir takım.' : qualityRating === 2 ? 'Zayıf, amatör seviye.' : 'Çok zayıf, organize değil.'}
                        </Text>
                    </View>

                    <TouchableOpacity 
                        style={{backgroundColor: colors.primary, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10}}
                        onPress={handleSubmitRating}
                    >
                        <Text style={{color: 'white', fontSize: 16, fontWeight: 'bold'}}>Değerlendirmeyi Gönder ⭐</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>

        {/* === MAÇIN YILDIZI MODALI === */}
        <Modal animationType="fade" transparent={true} visible={motmModalVisible} onRequestClose={() => resetFlow()}>
            <View style={styles.modalOverlayCenter}>
                <View style={[styles.teamDetailsModalBox, { width: '85%', maxHeight: '80%' }]}>
                    <View style={styles.tdHeader}>
                        <Text style={styles.tdTitle}>Maçın Yıldızı 🌟</Text>
                        <TouchableOpacity onPress={() => resetFlow()}><X size={24} color={colors.dark} /></TouchableOpacity>
                    </View>
                    <Text style={{textAlign: 'center', fontSize: 13, color: colors.secondary, marginBottom: 15}}>
                        Bugün sahadaki eforuyla takımını sırtlayan oyuncunu seç!
                    </Text>

                    {isMotmLoading ? (
                        <ActivityIndicator size="large" color="#F59E0B" style={{marginVertical: 30}} />
                    ) : myTeamMembers.length === 0 ? (
                        <Text style={{textAlign: 'center', color: colors.danger, marginVertical: 20}}>Takımda onaylı oyuncu bulunamadı.</Text>
                    ) : (
                        <ScrollView showsVerticalScrollIndicator={false} style={{maxHeight: 300}}>
                            {myTeamMembers.map(member => (
                                <TouchableOpacity 
                                    key={member.id} 
                                    style={[{flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#f9f9f9', borderRadius: 15, marginBottom: 10, borderWidth: 1, borderColor: '#eee'}, selectedMotmId === member.id && {backgroundColor: '#8B5CF6', borderColor: '#8B5CF6'}]}
                                    onPress={() => setSelectedMotmId(member.id)}
                                >
                                    <Image source={{ uri: member.avatar_url || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={{width: 50, height: 50, borderRadius: 25}} />
                                    <View style={{flex: 1, marginLeft: 15}}>
                                        <Text style={[{fontSize: 16, fontWeight: 'bold', color: colors.dark}, selectedMotmId === member.id && {color: 'white'}]}>{member.full_name}</Text>
                                        <Text style={[{fontSize: 12, color: colors.secondary, marginTop: 2}, selectedMotmId === member.id && {color: 'rgba(255,255,255,0.8)'}]}>{member.position || 'Oyuncu'}</Text>
                                    </View>
                                    {selectedMotmId === member.id && <Star size={24} color="#FCD34D" fill="#FCD34D" />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    )}

                    {!isMotmLoading && myTeamMembers.length > 0 && (
                        <TouchableOpacity 
                            style={{backgroundColor: selectedMotmId ? '#8B5CF6' : '#ccc', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 15}}
                            disabled={!selectedMotmId}
                            onPress={handleSubmitMotm}
                        >
                            <Text style={{color: 'white', fontSize: 16, fontWeight: 'bold'}}>🌟 Yıldızı Tescil Et</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </Modal>

        {/* === MAÇ DETAY MODALI === */}
        <Modal animationType="slide" transparent={true} visible={matchDetailModalVisible} onRequestClose={() => setMatchDetailModalVisible(false)}>
            <View style={styles.modalOverlayCenter}>
                <View style={[styles.teamDetailsModalBox, { width: '90%', maxHeight: '80%' }]}>
                    {selectedMatchDetail && (
                        <>
                            <View style={styles.tdHeader}>
                                <Text style={styles.tdTitle}>Maç Detayı</Text>
                                <TouchableOpacity onPress={() => setMatchDetailModalVisible(false)}><X size={24} color={colors.dark} /></TouchableOpacity>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false}>
                                <View style={[styles.teamsContainer, { marginTop: 10, marginBottom: 20 }]}>
                                    <View style={styles.team}>
                                        <Text style={[styles.teamName, { fontSize: 18 }]}>{selectedMatchDetail.homeTeamName}</Text>
                                    </View>
                                    
                                    <View style={styles.vsContainer}>
                                        {selectedMatchDetail.isFinished ? (
                                            <View style={[styles.scoreBox, { paddingHorizontal: 15, paddingVertical: 8 }]}>
                                                <Text style={[styles.scoreText, { fontSize: 24 }]}>{selectedMatchDetail.score_home} - {selectedMatchDetail.score_away}</Text>
                                            </View>
                                        ) : (
                                            <Text style={styles.vsText}>VS</Text>
                                        )}
                                    </View>

                                    <View style={styles.team}>
                                        {selectedMatchDetail.away_team_id ? (
                                            <Text style={[styles.teamName, { fontSize: 18 }]}>{selectedMatchDetail.awayTeamName}</Text>
                                        ) : (
                                            <Text style={[styles.teamName, { color: colors.secondary, fontStyle: 'italic' }]}>Rakip Bekleniyor</Text>
                                        )}
                                    </View>
                                </View>

                                <View style={{ backgroundColor: '#f9f9f9', padding: 15, borderRadius: 12, marginBottom: 20 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                        <CalendarCheck size={16} color={colors.primary} style={{ marginRight: 8 }} />
                                        <Text style={{ fontSize: 14, color: colors.dark }}>{formatServerDate(selectedMatchDetail.date)}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                        <MapPin size={16} color={colors.primary} style={{ marginRight: 8 }} />
                                        <Text style={{ fontSize: 14, color: colors.dark }}>{selectedMatchDetail.location}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Activity size={16} color={colors.primary} style={{ marginRight: 8 }} />
                                        <Text style={{ fontSize: 14, color: colors.dark }}>
                                            Durum: {selectedMatchDetail.isFinished ? 'Maç Bitti' : selectedMatchDetail.isScheduled ? 'Oynanacak' : 'Rakip Bekleniyor'}
                                        </Text>
                                    </View>
                                </View>

                                {selectedMatchDetail.latitude && selectedMatchDetail.longitude && (
                                    <TouchableOpacity 
                                        style={{ height: 150, borderRadius: 12, overflow: 'hidden', marginBottom: 20 }}
                                        activeOpacity={0.8}
                                        onPress={() => {
                                            const lat = parseFloat(selectedMatchDetail.latitude);
                                            const lng = parseFloat(selectedMatchDetail.longitude);
                                            const label = selectedMatchDetail.location || "Maç Konumu";
                                            const url = Platform.select({
                                                ios: `maps:0,0?q=${label}@${lat},${lng}`,
                                                android: `geo:0,0?q=${lat},${lng}(${label})`
                                            });
                                            if (url) {
                                                Linking.openURL(url).catch(err => console.error('Harita açılamadı', err));
                                            }
                                        }}
                                    >
                                        <MapView
                                            style={{ flex: 1 }}
                                            pointerEvents="none"
                                            initialRegion={{
                                                latitude: parseFloat(selectedMatchDetail.latitude),
                                                longitude: parseFloat(selectedMatchDetail.longitude),
                                                latitudeDelta: 0.01,
                                                longitudeDelta: 0.01,
                                            }}
                                            scrollEnabled={false}
                                            zoomEnabled={false}
                                        >
                                            <Marker
                                                coordinate={{
                                                    latitude: parseFloat(selectedMatchDetail.latitude),
                                                    longitude: parseFloat(selectedMatchDetail.longitude),
                                                }}
                                                title={selectedMatchDetail.location}
                                            />
                                        </MapView>
                                        <View style={{position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.9)', padding: 6, borderRadius: 8}}>
                                            <Text style={{fontSize: 12, fontWeight: 'bold', color: colors.primary}}>📍 Yol Tarifi Al</Text>
                                        </View>
                                    </TouchableOpacity>
                                )}

                                {/* Aksiyon Butonları (Kaptanlar İçin) */}
                                <View style={{ marginTop: 10 }}>
                                    {selectedMatchDetail.isScheduled && selectedMatchDetail.amICaptain && (
                                        <TouchableOpacity 
                                            style={[styles.chatButton, { marginBottom: 10 }]}
                                            onPress={() => {
                                                setMatchDetailModalVisible(false);
                                                router.push({ pathname: '/main/match-chat', params: { id: selectedMatchDetail.id, title: `${selectedMatchDetail.homeTeamName} vs ${selectedMatchDetail.awayTeamName}` } } as any);
                                            }}
                                        >
                                            <MessageCircle size={16} color="white" style={{marginRight: 5}}/>
                                            <Text style={{color: 'white', fontWeight: 'bold', fontSize: 14}}>Rakip Kaptanla Konuş</Text>
                                        </TouchableOpacity>
                                    )}

                                    {selectedMatchDetail.isFinished && selectedMatchDetail.amICaptain && matchActions[selectedMatchDetail.id]?.canRate && selectedMatchDetail.opponentTeamId && (
                                        <TouchableOpacity 
                                            style={[styles.chatButton, { backgroundColor: colors.success, marginBottom: 10 }]} 
                                            onPress={() => {
                                                setMatchDetailModalVisible(false);
                                                setActiveMatchId(selectedMatchDetail.id);
                                                setActiveOpponentId(selectedMatchDetail.opponentTeamId);
                                                setActiveOpponentName(selectedMatchDetail.opponentTeamName);
                                                setActiveMyTeamId(selectedMatchDetail.myTeamId);
                                                setFairPlayRating(5);
                                                setQualityRating(3);
                                                setFlowState('rating');
                                            }}
                                        >
                                            <ShieldAlert size={16} color="white" style={{marginRight: 5}} />
                                            <Text style={{color: 'white', fontWeight: 'bold', fontSize: 14}}>Rakibi Değerlendir</Text>
                                        </TouchableOpacity>
                                    )}

                                    {selectedMatchDetail.isFinished && selectedMatchDetail.amICaptain && matchActions[selectedMatchDetail.id]?.canMotm && selectedMatchDetail.myTeamId && (
                                        <TouchableOpacity 
                                            style={[styles.chatButton, { backgroundColor: '#8B5CF6', marginBottom: 10 }]} 
                                            onPress={() => {
                                                setMatchDetailModalVisible(false);
                                                openMotmModal(selectedMatchDetail.id, selectedMatchDetail.myTeamId!);
                                            }}
                                        >
                                            <Star size={16} color="white" style={{marginRight: 5}} />
                                            <Text style={{color: 'white', fontWeight: 'bold', fontSize: 14}}>Maçın Yıldızını Seç</Text>
                                        </TouchableOpacity>
                                    )}

                                    {selectedMatchDetail.isFinished && selectedMatchDetail.myTeamId && (
                                        (selectedMatchDetail.myTeamId === selectedMatchDetail.home_team_id && selectedMatchDetail.motm_home_user_id) ||
                                        (selectedMatchDetail.myTeamId === selectedMatchDetail.away_team_id && selectedMatchDetail.motm_away_user_id)
                                    ) && (
                                        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, padding: 15, backgroundColor: '#FEF3C7', borderRadius: 12}}>
                                            <Star size={20} color="#F59E0B" fill="#F59E0B" />
                                            <Text style={{fontSize: 14, color: '#D97706', marginLeft: 8, fontWeight: 'bold'}}>Takımınızın yıldızı belirlendi.</Text>
                                        </View>
                                    )}

                                    {!selectedMatchDetail.isFinished && !selectedMatchDetail.isScheduled && !selectedMatchDetail.isMyMatch && selectedMatchDetail.status === 'pending' && (
                                        <TouchableOpacity style={[styles.chatButton, { backgroundColor: colors.primary }]} onPress={() => handleJoinMatch(selectedMatchDetail.id)}>
                                            <Swords size={16} color="white" style={{marginRight: 5}} />
                                            <Text style={{color: 'white', fontWeight: 'bold', fontSize: 14}}>Maça Katıl</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </ScrollView>
                        </>
                    )}
                </View>
            </View>
        </Modal>

    </View>
  );
};

const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: colors.dark },
  createButton: { flexDirection: 'row', backgroundColor: colors.success, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, alignItems: 'center' },
  createButtonText: { color: colors.white, fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.dark, marginLeft: 20, marginBottom: 15, marginTop: 10 },
  emptyText: { textAlign: 'center', color: colors.secondary, marginTop: 20, fontSize: 16 },
  
  matchCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, marginHorizontal: 20, padding: 15, borderRadius: 15, marginBottom: 10, elevation: 2 },
  cardConfirmed: { borderLeftWidth: 5, borderLeftColor: colors.success },
  cardPending: { borderLeftWidth: 5, borderLeftColor: colors.warning },
  cardFinished: { borderLeftWidth: 5, borderLeftColor: '#999' },
  matchInfo: { flex: 1, marginLeft: 15 },
  matchOpponent: { fontSize: 18, fontWeight: '600', color: colors.dark },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  matchDetail: { fontSize: 14, color: colors.secondary },
  matchStatus: { fontSize: 14, fontWeight: 'bold', color: colors.success, marginTop: 6 },
  
  mapSmallButton: { backgroundColor: '#E0F2FE', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, flexDirection: 'row', alignItems: 'center' },
  chatButton: { flexDirection: 'row', backgroundColor: colors.warning, padding: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10, alignSelf: 'flex-start' },

  actionsContainer: { alignItems: 'center' },
  actionButton: { padding: 8 },
  scoreText: { fontSize: 24, fontWeight: 'bold', color: colors.dark, marginTop: 5 },
  
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)' },
  modalView: { backgroundColor: colors.card, borderRadius: 25, padding: 20, shadowColor: '#000', elevation: 5, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, zIndex: 100 }, 
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.dark },
  input: { backgroundColor: '#f0f0f0', padding: 15, borderRadius: 10, marginBottom: 15, fontSize: 16 },
  label: { marginBottom: 10, fontWeight: '600', color: colors.secondary },
  
  mapSelectButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#eff6ff', borderWidth: 1, borderColor: colors.primary, padding: 15, borderRadius: 10, borderStyle: 'dashed' },

  saveButton: { backgroundColor: colors.success, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  teamSelector: { flexDirection: 'row', marginBottom: 20, height: 50 },
  teamButton: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', marginRight: 10, justifyContent: 'center', backgroundColor: '#fff' },
  teamButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  teamButtonText: { color: colors.dark },
  teamButtonTextActive: { color: colors.white, fontWeight: 'bold' },
  dateTimeContainer: { flexDirection: 'column', gap: 12, marginBottom: 20 },
  datePickerButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f0f0', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#ddd' },
  dateText: { marginLeft: 12, color: colors.dark, fontWeight: '500', flex: 1 },

  scoreInputContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  scoreBox: { alignItems: 'center', flex: 1 },
  scoreInput: { backgroundColor: '#f0f0f0', width: 60, height: 60, borderRadius: 10, textAlign: 'center', fontSize: 24, fontWeight: 'bold' },
  scoreSeparator: { fontSize: 30, fontWeight: 'bold', marginHorizontal: 10 },
  scoreLabel: { marginBottom: 5, fontWeight: '600', color: colors.secondary },

  ratingSection: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 15, marginBottom: 15 },
  ratingSectionTitle: { fontSize: 16, fontWeight: 'bold', color: colors.dark },
  starsContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 5 },
  ratingFeedback: { textAlign: 'center', fontSize: 12, fontWeight: '600', marginTop: 5 },

  motmCard: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#f9f9f9', borderRadius: 15, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  motmCardActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }, 
  motmAvatar: { width: 50, height: 50, borderRadius: 25 },
  motmName: { fontSize: 16, fontWeight: 'bold', color: colors.dark },
  motmPos: { fontSize: 12, color: colors.secondary, marginTop: 2 },
  
  modalOverlayCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
  teamDetailsModalBox: { backgroundColor: colors.card, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  tdHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15, marginBottom: 15 },
  tdTitle: { fontSize: 18, fontWeight: 'bold', color: colors.dark },
  teamsContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  team: { flex: 1, alignItems: 'center' },
  teamName: { fontSize: 14, fontWeight: 'bold', color: colors.dark, textAlign: 'center' },
  vsContainer: { paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  vsText: { fontSize: 16, fontWeight: 'bold', color: colors.secondary },
});

export default ScheduleScreen;