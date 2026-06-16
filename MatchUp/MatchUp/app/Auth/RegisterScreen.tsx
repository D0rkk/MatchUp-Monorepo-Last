import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router'; 
import * as Animatable from 'react-native-animatable';
import { Check } from 'lucide-react-native';
import colors from '../../src/constants/Colors'; 
import { registerUser } from '../../src/api/userApi';
import { useAuth } from '../../src/context/AuthContext';

const RegisterScreen: React.FC = () => {

  const router = useRouter();
  const { login } = useAuth();
    
  const [fullName, setFullName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isFacilityOwner, setIsFacilityOwner] = useState(false);
  const [facilitySecretKey, setFacilitySecretKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    // 1. Validasyonlar
    if (!fullName || !surname || !email || !password) {
        Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
        return;
    }
    
    if (password !== confirmPassword) {
        Alert.alert('Hata', 'Şifreler eşleşmiyor!');
        return;
    }

    // 2. API Çağrısı Başlangıcı
    setIsLoading(true);

    try {
        // Backend'e istek gönder
        const response = await registerUser({
            fullName: `${fullName} ${surname}`,
            email,
            password,
            isFacilityOwner,
            facilitySecretKey: isFacilityOwner ? facilitySecretKey : undefined
        });

        // Başarılı olduğunda
        console.log('Kayıt Başarılı:', response);
        if (response.token) {
            await login(response.token, response.user);
        }
        Alert.alert('Başarılı', 'Hesabınız oluşturuldu! Şimdi avatarınızı tasarlayın.', [
            { 
                text: 'Tamam', 
                onPress: () => {
                    // Avatar oluşturma ekranına yönlendir
                    router.replace('/Auth/AvatarCreatorScreen' as any); 
                }
            }
        ]);

    } catch (error: any) {
        // Hata olduğunda
        console.error('Kayıt Hatası:', error);
        Alert.alert('Kayıt Başarısız', error.message || 'Bir hata oluştu.');
    } finally {
        // İşlem bittiğinde yüklemeyi durdur
        setIsLoading(false);
    }
  };
  
  
  const handleGoToLogin = () => {
      
      router.replace('/Auth/LoginScreen' as any);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Animatable.Text animation="fadeInDown" duration={1500} style={styles.title}>
        Hesap Oluştur
      </Animatable.Text>

      <Animatable.View animation="fadeInUp" delay={500} duration={1500} style={styles.form}>
        {/* Tam İsim Alanı */}
        <TextInput
          style={styles.input}
          placeholder="Adınız"
          placeholderTextColor={colors.lightGray} 
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
        {/* Soyad Alanı */}
        <TextInput
          style={styles.input}
          placeholder="Soyadınız"
          placeholderTextColor={colors.lightGray} 
          value={surname}
          onChangeText={setSurname}
          autoCapitalize="words"
        />
        {/* Email Alanı */}
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.lightGray} 
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {/* Şifre Alanı */}
        <TextInput
          style={styles.input}
          placeholder="Şifre"
          placeholderTextColor={colors.lightGray}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        {/* Şifre Tekrar Alanı */}
        <TextInput
          style={styles.input}
          placeholder="Şifre Tekrar"
          placeholderTextColor={colors.lightGray}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        {/* Halı Saha Sahibi Checkbox */}
        <TouchableOpacity 
          style={styles.checkboxContainer}
          onPress={() => setIsFacilityOwner(!isFacilityOwner)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkbox, isFacilityOwner && styles.checkboxChecked]}>
            {isFacilityOwner && <Check size={16} color={colors.white} strokeWidth={3} />}
          </View>
          <Text style={styles.checkboxLabel}>Halı saha sahibi olarak kaydol</Text>
        </TouchableOpacity>

        {/* Tesis Doğrulama Kodu */}
        {isFacilityOwner && (
          <TextInput
            style={styles.input}
            placeholder="Tesis Doğrulama Kodu (Secret Key)"
            placeholderTextColor={colors.lightGray}
            value={facilitySecretKey}
            onChangeText={setFacilitySecretKey}
            secureTextEntry
          />
        )}

        <TouchableOpacity 
            style={[styles.button, isLoading && styles.buttonDisabled]} 
            onPress={handleRegister} 
            activeOpacity={0.8}
            disabled={isLoading}
        >
          {isLoading ? (
              <ActivityIndicator color={colors.white} />
          ) : (
              <Text style={styles.buttonText}>Kaydol</Text>
          )}
        </TouchableOpacity>

        {/* Giriş ekranına yönlendirme */}
        <TouchableOpacity onPress={handleGoToLogin}>
          <Text style={styles.linkText}>Zaten hesabım var</Text>
        </TouchableOpacity>
      </Animatable.View>
    </KeyboardAvoidingView>
  );
};

// 3. STİLLER (Değişmedi)
const styles = StyleSheet.create({
  container: {
    flex:1,
    justifyContent:'center',
    alignItems:'center',
    backgroundColor: colors.dark,
    padding:20,
  },
  title: {
    fontSize:36,
    color:colors.primary,
    fontWeight:'bold',
    marginBottom:30,
  },
  form: {
    width:'100%',
    alignItems:'center',
  },
  input: {
    width:'100%',
    backgroundColor: colors.primary + '33', 
    color: colors.white,
    paddingVertical:12,
    paddingHorizontal:20,
    borderRadius:25,
    marginBottom:15, 
    fontSize: 16,
  },
  button: {
    width:'100%',
    backgroundColor: colors.success,
    paddingVertical:14,
    borderRadius:25,
    alignItems:'center',
    marginBottom:15,
    marginTop: 5, 
    height: 50, // Sabit yükseklik, loading sırasında zıplamayı önler
    justifyContent: 'center',
  },
  buttonDisabled: {
      opacity: 0.7,
  },
  buttonText: {
    color: colors.white,
    fontSize:18,
    fontWeight:'600',
  },
  linkText: {
    color: colors.primary,
    fontSize:16,
    marginTop:10,
    textDecorationLine:'underline',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
  },
  checkboxLabel: {
    color: colors.white,
    fontSize: 16,
  },
});

export default RegisterScreen;