import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../src/constants/Colors';

const ForgotPasswordScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Şifre Sıfırlama Ekranı</Text>
      <Text style={styles.subText}>Yakında...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.dark,
    marginBottom: 10,
  },
  subText: {
    fontSize: 16,
    color: Colors.secondary,
  },
});

export default ForgotPasswordScreen;
