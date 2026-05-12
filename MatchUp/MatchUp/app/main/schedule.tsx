import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator, Alert, Modal, TextInput, Platform, KeyboardAvoidingView, Image } from 'react-native';
import Colors from '../../src/constants/Colors';
import { PlusCircle, CalendarCheck, ShieldAlert, MapPin, X, Calendar, Clock, Trash2, Swords, Edit, Trophy, MessageCircle, Star, Zap } from 'lucide-react-native';
import { getMatches, createMatch, deleteMatch, joinMatch, updateMatchScore } from '../../src/api/matchApi';
import { selectMotm } from '../../src/api/matchApi'; 
import { getTeams, rateTeam, getTeamLineupData} from '../../src/api/teamApi';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter, useLocalSearchParams } from 'expo-router';

const ScheduleScreen: React.FC = () => {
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
  
  const [rateModalVisible, setRateModalVisible] = useState(false);
  const [targetTeamIdToRate, setTargetTeamIdToRate] = useState<number | null>(null);
  const [targetTeamNameToRate, setTargetTeamNameToRate] = useState<string>('');
  const [fairPlayRating, setFairPlayRating] = useState<number>(5);
  const [qualityRating, setQualityRating] = useState<number>(3); 

  const [motmModalVisible, setMotmModalVisible] = useState(false);
  const [motmMatchId, setMotmMatchId] = useState<number | null>(null);
  const [myTeamMembers, setMyTeamMembers] = useState<any[]>([]);
  const [selectedMotmId, setSelectedMotmId] = useState<number | null>(null);
  const [isMotmLoading, setIsMotmLoading] = useState(false);

  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [locationInput, setLocationInput] = useState('');
  const [selectedCoordinates, setSelectedCoordinates] = useState<{lat: number, lng: number} | null>(null);

  // ZİNCİRLEME AKIŞ İÇİN BENİM TAKIMIMIN ID'SİNİ TUTUYORUZ
  const [myTeamIdState, setMyTeamIdState] = useState<number | null>(null);
  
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

  // ZİNCİR ADIM 1: Skoru Gir → ZİNCİRE BAŞLA
  const openScoreModal = (matchId: number, opponentId: number | null, opponentName: string, myTeamId: number | null) => {
      setSelectedMatchId(matchId);
      setTargetTeamIdToRate(opponentId);
      setTargetTeamNameToRate(opponentName);
      setMyTeamIdState(myTeamId);
      setScoreHome('');
      setScoreAway('');
      setScoreModalVisible(true);
  };

  const handleSaveScore = async () => {
      if (!scoreHome || !scoreAway || !selectedMatchId) return Alert.alert("Hata", "Skorları giriniz.");
      try {
          await updateMatchScore(selectedMatchId, parseInt(scoreHome), parseInt(scoreAway));
          
          // Skor kaydı başarılı! Modal zincirini hemen başlat (Alert'siz)
          setScoreModalVisible(false);
          
          // 700ms bekleme: skor modali kapatılsın, animasyon tamamlansın
          setTimeout(() => {
              if (targetTeamIdToRate && targetTeamIdToRate !== null) {
                  // Rakip takım var, değerlendirme yapacağız (en uzun akış)
                  setFairPlayRating(5);
                  setQualityRating(3);
                  setRateModalVisible(true);
              } else if (myTeamIdState) {
                  // Rakip olmadan MOTM seçimine geç
                  setMotmMatchId(selectedMatchId);
                  setSelectedMotmId(null);
                  setIsMotmLoading(true);
                  setMotmModalVisible(true);
                  loadMotmTeamData(myTeamIdState);
              } else {
                  Alert.alert("Başarılı", "Maç sonucu kaydedildi! ✅");
                  fetchData();
              }
          }, 700);

      } catch (e: any) {
          Alert.alert("Hata", e.message);
      }
  };

  // ZİNCİR ADIM 2: Rakibi Değerlendir → MOTM'ye HAZIRLA
  const handleSubmitRating = async () => {
      if (!targetTeamIdToRate) return Alert.alert("Hata", "Rakip takımı seçiniz.");
      
      try {
          await rateTeam(targetTeamIdToRate, fairPlayRating, qualityRating);
          
          // Değerlendirme başarılı! Rating modalını kapat
          setRateModalVisible(false);
          
          // 1000ms bekleme: modal kapatılsın + Alert dismiss olsun, sonra MOTM modali açılsın
          setTimeout(() => {
              if (selectedMatchId && myTeamIdState) {
                  // MOTM modalını başla ve loading spinner göster
                  setMotmMatchId(selectedMatchId);
                  setSelectedMotmId(null);
                  setIsMotmLoading(true);
                  setMotmModalVisible(true);
                  
                  // MOTM verilerini paralel olarak çek
                  loadMotmTeamData(myTeamIdState);
              } else {
                  Alert.alert("Tamamlandı", "Değerlendirme kaydedildi.");
                  fetchData();
              }
          }, 1000);
          
      } catch (e: any) {
          Alert.alert("Hata", e.message || "Değerlendirme yapılamadı.");
          setIsMotmLoading(false);
      }
  };

  // ZİNCİR ADIM 3: MOTM Verileri Yükle (Async)
  const loadMotmTeamData = async (myTeamId: number) => {
      try {
          const teamData = await getTeamLineupData(myTeamId);
          const safeMembers = teamData.members || [];
          const activeMembers = safeMembers.filter((m: any) => m.status === 'approved' || String(m.id) === String(teamData.captain_id));
          setMyTeamMembers(activeMembers);
      } catch (error) {
          console.error("MOTM verisi çekilemedi:", error);
          Alert.alert("Hata", "Takım oyuncuları getirilemedi.");
          setMotmModalVisible(false);
      } finally {
          setIsMotmLoading(false);
      }
  };

  // ZİNCİR ADIM 3: Yıldızı Seç
  const openMotmModal = async (matchId: number, myTeamId: number) => {
      setMotmMatchId(matchId);
      setSelectedMotmId(null);
      setIsMotmLoading(true);
      setMotmModalVisible(true);

      try {
          const teamData = await getTeamLineupData(myTeamId);
          const safeMembers = teamData.members || [];
          const activeMembers = safeMembers.filter((m: any) => m.status === 'approved' || String(m.id) === String(teamData.captain_id));
          setMyTeamMembers(activeMembers);
      } catch (error) {
          Alert.alert("Hata", "Takım oyuncuları getirilemedi.");
          setMotmModalVisible(false);
      } finally {
          setIsMotmLoading(false);
      }
  };;

  const handleSubmitMotm = async () => {
      if (!motmMatchId || !selectedMotmId) return Alert.alert("Uyarı", "Lütfen bir oyuncu seçin.");
      
      try {
          await selectMotm(motmMatchId, selectedMotmId);
          Alert.alert("🌟 Efsanevi!", "Skor, Takım Puanları ve Maçın Yıldızı başarıyla kaydedildi!");
          
          // Modal'ı kapat
          setMotmModalVisible(false);
          
          // 500ms sonra verileri yenile
          setTimeout(() => {
              fetchData();
          }, 500);
          
      } catch (error: any) {
          Alert.alert("Hata", error.message || "Seçim yapılamadı.");
      }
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
                    <PlusCircle size={20} color={Colors.white} style={{ marginRight: 5 }} />
                    <Text style={styles.createButtonText}>Yeni Maç Planla</Text>
                </TouchableOpacity>
            </View>
            
            <Text style={styles.sectionTitle}>Maç Fikstürü</Text>

            {loading ? <ActivityIndicator size="large" color={Colors.primary} style={{marginTop: 20}} /> : 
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
                    <View key={match.id} style={[
                        styles.matchCard, 
                        isFinished ? styles.cardFinished : (isScheduled ? styles.cardConfirmed : styles.cardPending)
                    ]}>
                       
                        <View>
                            {isFinished ? <Trophy size={30} color={Colors.warning} /> :
                             isScheduled ? <CalendarCheck size={30} color={Colors.success} /> : 
                             <ShieldAlert size={30} color={Colors.warning} />}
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
                                        <MapPin size={14} color={Colors.secondary} />
                                        <Text style={[styles.matchDetail, {marginLeft: 4, flex: 1}]} numberOfLines={1}>
                                            {match.location}
                                        </Text>
                                    </View>
                                    <TouchableOpacity 
                                        style={styles.mapSmallButton}
                                        onPress={() => router.push({ pathname: '/main/map', params: { focusMatchId: match.id } } as any)}
                                    >
                                        <MapPin size={12} color={Colors.primary} style={{marginRight: 3}} />
                                        <Text style={{ fontSize: 11, color: Colors.primary, fontWeight: 'bold' }}>Harita</Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            <Text style={[styles.matchStatus, !isFinished && !isScheduled && { color: Colors.warning }]}>
                                {isFinished ? 'Maç Bitti' : isScheduled ? 'Oynanacak' : 'Rakip Bekleniyor'}
                            </Text>

                            {isScheduled && amICaptain && (
                                <TouchableOpacity 
                                    style={styles.chatButton}
                                    onPress={() => router.push({ pathname: '/main/match-chat', params: { id: match.id, title: `${homeTeamName} vs ${awayTeamName}` } } as any)}
                                >
                                    <MessageCircle size={16} color="white" style={{marginRight: 5}}/>
                                    <Text style={{color: 'white', fontWeight: 'bold', fontSize: 13}}>Rakip Kaptanla Konuş</Text>
                                </TouchableOpacity>
                            )}

                            {isFinished && amICaptain && !match.motm_user_id && myTeamId && (
                                <TouchableOpacity 
                                    style={[styles.chatButton, { backgroundColor: '#8B5CF6', marginTop: 10 }]} 
                                    onPress={() => openMotmModal(match.id, myTeamId!)}
                                >
                                    <Star size={16} color="white" style={{marginRight: 5}} />
                                    <Text style={{color: 'white', fontWeight: 'bold', fontSize: 13}}>Kendi Takımından Yıldız Seç</Text>
                                </TouchableOpacity>
                            )}

                            {isFinished && match.motm_user_id && (
                                <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 10}}>
                                    <Star size={14} color="#F59E0B" fill="#F59E0B" />
                                    <Text style={{fontSize: 12, color: Colors.secondary, marginLeft: 5, fontStyle: 'italic'}}>Bu maçın yıldızı belirlendi.</Text>
                                </View>
                            )}

                        </View>
                      
                        <View style={styles.actionsContainer}>
                            {!isMyMatch && match.status === 'pending' && (
                                <TouchableOpacity style={styles.actionButton} onPress={() => handleJoinMatch(match.id)}>
                                    <Swords size={22} color={Colors.primary} />
                                </TouchableOpacity>
                            )}

                            {/* DÜZELTME: opponentTeamId null olsa bile butonu gösteriyoruz. */}
                            {isScheduled && amICaptain && (
                                <TouchableOpacity style={styles.actionButton} onPress={() => openScoreModal(match.id, opponentTeamId, opponentTeamName, myTeamId)}>
                                    <Edit size={22} color={Colors.primary} />
                                </TouchableOpacity>
                            )}

                            {isMyMatch && !isFinished && (
                                <TouchableOpacity style={styles.actionButton} onPress={() => handleDeleteMatch(match.id)}>
                                    <Trash2 size={20} color={Colors.danger} />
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
                            <X size={24} color={Colors.dark} />
                        </TouchableOpacity>
                    </View>
                    
                    <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 20 }}>
                        {/* OTOMATIK TAKIMI GÖSTER */}
                        <View style={{ marginBottom: 20, backgroundColor: '#f0f9ff', padding: 15, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: Colors.primary }}>
                            <Text style={{ fontSize: 13, color: Colors.secondary, marginBottom: 5 }}>Ev Sahibi Takım (Otomatik)</Text>
                            <Text style={{ fontSize: 16, fontWeight: 'bold', color: Colors.dark }}>{autoSelectedTeamName || 'Yükleniyor...'}</Text>
                        </View>

                        {/* TARİH SEÇİMİ */}
                        <Text style={styles.label}>Tarih</Text>
                        <TouchableOpacity 
                            style={[styles.datePickerButton, { marginBottom: 15 }]} 
                            onPress={() => setShowDatePicker(true)}
                        >
                            <Calendar size={20} color={Colors.primary} />
                            <Text style={[styles.dateText, { color: Colors.dark }]}>{formatDateDisplay(date)}</Text>
                        </TouchableOpacity>
                        {showDatePicker && <DateTimePicker value={date} mode="date" display="default" onChange={onDateChange} minimumDate={new Date()} />}

                        {/* SAAT SEÇİMİ */}
                        <Text style={styles.label}>Saat</Text>
                        <TouchableOpacity 
                            style={[styles.datePickerButton, { marginBottom: 20 }]} 
                            onPress={() => setShowTimePicker(true)}
                        >
                            <Clock size={20} color={Colors.primary} />
                            <Text style={[styles.dateText, { color: Colors.dark }]}>{formatTimeDisplay(date)}</Text>
                        </TouchableOpacity>
                        {showTimePicker && <DateTimePicker value={date} mode="time" display="default" onChange={onTimeChange} />}

                        {/* SAHA ADI */}
                        <Text style={styles.label}>Saha Adı</Text>
                        <TextInput 
                            style={[styles.input, { marginBottom: 20 }]} 
                            placeholder="Örn: Atatürk Mah. Çim Saha" 
                            value={locationInput} 
                            onChangeText={setLocationInput} 
                            placeholderTextColor={Colors.secondary}
                        />

                        {/* KONUM SEÇİMİ */}
                        <Text style={styles.label}>Maç Yeri Konumu</Text>
                        <TouchableOpacity 
                            style={[styles.mapSelectButton, selectedCoordinates && { backgroundColor: '#d1fae5', borderColor: Colors.success }]} 
                            onPress={() => {
                                setModalVisible(false);
                                router.push({ pathname: '/main/map', params: { isPicking: 'true' } } as any);
                            }}
                        >
                            <MapPin size={20} color={selectedCoordinates ? Colors.success : Colors.primary} style={{ marginRight: 10 }} />
                            <Text style={{ color: selectedCoordinates ? Colors.success : Colors.primary, fontWeight: 'bold', fontSize: 15 }}>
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
                        <TouchableOpacity onPress={() => setScoreModalVisible(false)}><X size={24} color={Colors.dark} /></TouchableOpacity>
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
                    <TouchableOpacity style={[styles.saveButton, {backgroundColor: Colors.primary}]} onPress={handleSaveScore}><Text style={styles.saveButtonText}>Skoru Kaydet ve Oylamaya Geç</Text></TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>

        <Modal animationType="slide" transparent={true} visible={rateModalVisible} onRequestClose={() => {}}>
            <View style={styles.modalOverlay}>
                <View style={[styles.modalView, { width: '90%' }]}>
                    <View style={styles.modalHeader}><Text style={styles.modalTitle}>Maç Bitti! Rakibi Değerlendir</Text></View>
                    <Text style={{textAlign: 'center', fontSize: 15, color: Colors.secondary, marginBottom: 20}}>
                        <Text style={{fontWeight: 'bold', color: Colors.dark}}>{targetTeamNameToRate || 'Rakip'}</Text> takımına karşı oynadığınız maç nasıldı?
                    </Text>
                    <View style={styles.ratingSection}>
                        <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}><ShieldAlert size={18} color={Colors.success} style={{marginRight: 5}} /><Text style={styles.ratingSectionTitle}>Centilmenlik (Fair Play)</Text></View>
                        <View style={styles.starsContainer}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity key={star} onPress={() => setFairPlayRating(star)}><Star size={35} color={star <= fairPlayRating ? Colors.success : '#E5E7EB'} fill={star <= fairPlayRating ? Colors.success : 'transparent'} style={{marginHorizontal: 4}} /></TouchableOpacity>
                            ))}
                        </View>
                        <Text style={[styles.ratingFeedback, {color: Colors.success}]}>{fairPlayRating === 5 ? 'Mükemmel, çok saygılılardı!' : fairPlayRating >= 3 ? 'İyi, sorunsuz maçtı.' : 'Saygısız davranışlar vardı.'}</Text>
                    </View>
                    <View style={styles.ratingSection}>
                        <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}><Zap size={18} color="#F59E0B" style={{marginRight: 5}} /><Text style={styles.ratingSectionTitle}>Oyun Gücü ve Kalite</Text></View>
                        <View style={styles.starsContainer}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity key={star} onPress={() => setQualityRating(star)}><Star size={35} color={star <= qualityRating ? '#F59E0B' : '#E5E7EB'} fill={star <= qualityRating ? '#F59E0B' : 'transparent'} style={{marginHorizontal: 4}} /></TouchableOpacity>
                            ))}
                        </View>
                        <Text style={[styles.ratingFeedback, {color: '#F59E0B'}]}>{qualityRating === 5 ? 'İnanılmaz güçlü, profesyonel gibi!' : qualityRating === 3 ? 'Ortalama, dengeli bir takım.' : 'Zayıf, amatör seviye.'}</Text>
                    </View>
                    <TouchableOpacity style={[styles.saveButton, {backgroundColor: Colors.primary, marginTop: 20}]} onPress={handleSubmitRating}><Text style={styles.saveButtonText}>Puanları Onayla ve Yıldız Seç</Text></TouchableOpacity>
                </View>
            </View>
        </Modal>

        <Modal animationType="fade" transparent={true} visible={motmModalVisible} onRequestClose={() => setMotmModalVisible(false)}>
            <View style={styles.modalOverlay}>
                <View style={[styles.modalView, { width: '85%', maxHeight: '80%' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Maçın Yıldızı 🌟</Text>
                        <TouchableOpacity onPress={() => setMotmModalVisible(false)}><X size={24} color={Colors.dark} /></TouchableOpacity>
                    </View>
                    
                    <Text style={{textAlign: 'center', fontSize: 13, color: Colors.secondary, marginBottom: 15}}>
                        Bugün sahadaki eforuyla takımını sırtlayan oyuncunu seç ve onu taçlandır!
                    </Text>

                    {isMotmLoading ? (
                        <ActivityIndicator size="large" color="#F59E0B" style={{marginVertical: 20}} />
                    ) : myTeamMembers.length === 0 ? (
                        <Text style={{textAlign: 'center', color: Colors.danger}}>Takımda onaylı oyuncu bulunamadı.</Text>
                    ) : (
                        <ScrollView showsVerticalScrollIndicator={false} style={{maxHeight: 300}}>
                            {myTeamMembers.map(member => (
                                <TouchableOpacity 
                                    key={member.id} 
                                    style={[styles.motmCard, selectedMotmId === member.id && styles.motmCardActive]}
                                    onPress={() => setSelectedMotmId(member.id)}
                                >
                                    <Image source={{ uri: member.avatar_url || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.motmAvatar} />
                                    <View style={{flex: 1, marginLeft: 15}}>
                                        <Text style={[styles.motmName, selectedMotmId === member.id && {color: 'white'}]}>{member.full_name}</Text>
                                        <Text style={[styles.motmPos, selectedMotmId === member.id && {color: 'rgba(255,255,255,0.8)'}]}>{member.position || 'Oyuncu'}</Text>
                                    </View>
                                    {selectedMotmId === member.id && <Star size={24} color="#FCD34D" fill="#FCD34D" />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    )}

                    <TouchableOpacity 
                        style={[styles.saveButton, {backgroundColor: selectedMotmId ? '#8B5CF6' : '#ccc', marginTop: 15}]} 
                        disabled={!selectedMotmId}
                        onPress={handleSubmitMotm}
                    >
                        <Text style={styles.saveButtonText}>Yıldızı Gönder</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: Colors.dark },
  createButton: { flexDirection: 'row', backgroundColor: Colors.success, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, alignItems: 'center' },
  createButtonText: { color: Colors.white, fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: Colors.dark, marginLeft: 20, marginBottom: 15, marginTop: 10 },
  emptyText: { textAlign: 'center', color: Colors.secondary, marginTop: 20, fontSize: 16 },
  
  matchCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, marginHorizontal: 20, padding: 15, borderRadius: 15, marginBottom: 10, elevation: 2 },
  cardConfirmed: { borderLeftWidth: 5, borderLeftColor: Colors.success },
  cardPending: { borderLeftWidth: 5, borderLeftColor: Colors.warning },
  cardFinished: { borderLeftWidth: 5, borderLeftColor: '#999' },
  matchInfo: { flex: 1, marginLeft: 15 },
  matchOpponent: { fontSize: 18, fontWeight: '600', color: Colors.dark },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  matchDetail: { fontSize: 14, color: Colors.secondary },
  matchStatus: { fontSize: 14, fontWeight: 'bold', color: Colors.success, marginTop: 6 },
  
  mapSmallButton: { backgroundColor: '#E0F2FE', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, flexDirection: 'row', alignItems: 'center' },
  chatButton: { flexDirection: 'row', backgroundColor: Colors.warning, padding: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10, alignSelf: 'flex-start' },

  actionsContainer: { alignItems: 'center' },
  actionButton: { padding: 8 },
  scoreText: { fontSize: 24, fontWeight: 'bold', color: Colors.dark, marginTop: 5 },
  
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)' },
  modalView: { backgroundColor: 'white', borderRadius: 25, padding: 20, shadowColor: '#000', elevation: 5, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, zIndex: 100 }, 
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
  input: { backgroundColor: '#f0f0f0', padding: 15, borderRadius: 10, marginBottom: 15, fontSize: 16 },
  label: { marginBottom: 10, fontWeight: '600', color: Colors.secondary },
  
  mapSelectButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#eff6ff', borderWidth: 1, borderColor: Colors.primary, padding: 15, borderRadius: 10, borderStyle: 'dashed' },

  saveButton: { backgroundColor: Colors.success, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  teamSelector: { flexDirection: 'row', marginBottom: 20, height: 50 },
  teamButton: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', marginRight: 10, justifyContent: 'center', backgroundColor: '#fff' },
  teamButtonActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  teamButtonText: { color: Colors.dark },
  teamButtonTextActive: { color: Colors.white, fontWeight: 'bold' },
  dateTimeContainer: { flexDirection: 'column', gap: 12, marginBottom: 20 },
  datePickerButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f0f0', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#ddd' },
  dateText: { marginLeft: 12, color: Colors.dark, fontWeight: '500', flex: 1 },

  scoreInputContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  scoreBox: { alignItems: 'center', flex: 1 },
  scoreInput: { backgroundColor: '#f0f0f0', width: 60, height: 60, borderRadius: 10, textAlign: 'center', fontSize: 24, fontWeight: 'bold' },
  scoreSeparator: { fontSize: 30, fontWeight: 'bold', marginHorizontal: 10 },
  scoreLabel: { marginBottom: 5, fontWeight: '600', color: Colors.secondary },

  ratingSection: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 15, marginBottom: 15 },
  ratingSectionTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.dark },
  starsContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 5 },
  ratingFeedback: { textAlign: 'center', fontSize: 12, fontWeight: '600', marginTop: 5 },

  motmCard: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#f9f9f9', borderRadius: 15, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  motmCardActive: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' }, 
  motmAvatar: { width: 50, height: 50, borderRadius: 25 },
  motmName: { fontSize: 16, fontWeight: 'bold', color: Colors.dark },
  motmPos: { fontSize: 12, color: Colors.secondary, marginTop: 2 },
});

export default ScheduleScreen;