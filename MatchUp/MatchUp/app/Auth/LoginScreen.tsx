import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router'; 
import * as Animatable from 'react-native-animatable';
import colors from '../../src/constants/Colors'; 
import CheckBox from 'expo-checkbox'; 
import { loginUser } from '../../src/api/userApi';
import { useAuth } from '../../src/context/AuthContext';


const LoginScreen: React.FC = () => {
  const router = useRouter(); 
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false); 
  const { login } = useAuth(); // Context'ten login fonksiyonunu al
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
   
         console.log("Butona basıldı, işlem başlıyor...");    
      if (!email || !password) {
        alert('Lütfen email ve şifre girin.');
        return;
    }

    setIsLoading(true);
    try {
        // 1. API'ye sor
        const response = await loginUser({ email, password });
        
        console.log("Login Başarılı:", response);

        // 2. Başarılıysa Context'e kaydet (Bu işlem otomatik olarak /main'e yönlendirecek)
        await login(response.token, response.user);

    } catch (error: any) {
        console.error("Login Hatası (Frontend):", error); // Konsola yazdır
        alert(error.message || 'Giriş başarısız');
    } finally {
        setIsLoading(false);
    }
  };
  
 
  const handleGoToRegister = () => {
    router.push('/Auth/RegisterScreen'); 
  };
  
  
  const handleGoBack = () => {
    router.replace('/Auth/WelcomeScreen');
  };


  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Animatable.Text animation="fadeInDown" duration={1500} style={styles.title}>
        Giriş Yap
      </Animatable.Text>

      <Animatable.View animation="fadeInUp" delay={500} duration={1500} style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.lightGray} 
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Şifre"
          placeholderTextColor={colors.lightGray}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        
       
        <View style={styles.rememberMeContainer}>
          <CheckBox
            value={rememberMe}
            onValueChange={setRememberMe}
            color={rememberMe ? colors.primary : colors.lightGray}
            style={styles.checkbox}
          />
          <Text style={styles.rememberMeText}>Beni Hatırla</Text>
        </View>


        <TouchableOpacity style={styles.button} onPress={handleLogin} activeOpacity={0.8}>
          <Text style={styles.buttonText}>Giriş Yap</Text>
        </TouchableOpacity>

     
        <TouchableOpacity onPress={handleGoToRegister}>
          <Text style={[styles.linkText, styles.registerLink]}>Kaydol</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={handleGoBack}>
          <Text style={styles.linkText}>Geri dön</Text>
        </TouchableOpacity>
      </Animatable.View>
    </KeyboardAvoidingView>
  );
};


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
    marginBottom:40,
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
    marginBottom:20,
    fontSize: 16,
  },
  button: {
    width:'100%',
    backgroundColor: colors.success,
    paddingVertical:14,
    borderRadius:25,
    alignItems:'center',
    marginBottom:15,
    marginTop: 10, 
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
  registerLink: {
      marginBottom: 0, 
  },
  
  rememberMeContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 10,
    paddingHorizontal: 5,
  },
  checkbox: {
    marginRight: 8,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.lightGray,
  },
  rememberMeText: {
    color: colors.lightGray,
    fontSize: 14,
  }
});

export default LoginScreen;