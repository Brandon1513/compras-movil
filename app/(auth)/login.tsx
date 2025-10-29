// app/(auth)/login.tsx
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

import LoginBackground from "../../assets/images/background.png";
import Logo from "../../assets/images/LogoDasavena2023-01.png";
import { Colors } from "../../constants/Colors";
import { useAuth } from "../../lib/auth";

const LoginScreen: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Toast.show({ type: "error", text1: "Error", text2: "Completa todos los campos" });
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      Toast.show({ type: "success", text1: "Éxito", text2: "Inicio de sesión exitoso" });
      router.replace("/(tabs)/expedientes");
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || "No se pudo iniciar sesión.";
      Toast.show({ type: "error", text1: "Error", text2: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={LoginBackground}
      style={styles.bg}
      resizeMode="cover"
    >
      {/* Capa oscura que SIEMPRE cubre a pantalla completa */}
      <View style={styles.dim} />

      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            style={styles.fill}
            contentContainerStyle={styles.fillGrowCenter}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <SafeAreaView style={styles.safeArea}>
              <View style={styles.card}>
                <Image source={Logo} style={styles.logo} />
                <Text style={styles.title}>Iniciar Sesión</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Correo electrónico"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                  returnKeyType="next"
                />

                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.inputContrasena, { flex: 1 }]}
                    placeholder="Contraseña"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                    accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    <Ionicons name={showPassword ? "eye-off" : "eye"} size={22} color="#666" />
                  </TouchableOpacity>
                </View>

                {loading ? (
                  <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 20 }} />
                ) : (
                  <TouchableOpacity style={styles.button} onPress={handleLogin}>
                    <Text style={styles.buttonText}>Ingresar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </SafeAreaView>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  // rellenos utilitarios
  fill: { flex: 1 },
  fillGrowCenter: { flexGrow: 1, justifyContent: "center" },

  bg: { flex: 1, backgroundColor: "#000" }, // fallback por si la imagen tarda
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)", // la capa oscura que elimina el "corte"
  },

  safeArea: { paddingHorizontal: 0 }, // no necesita fondo; la capa dim ya cubre

  card: {
    alignSelf: "center",
    width: "90%",
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },

  logo: { width: 150, height: 150, marginBottom: 20, resizeMode: "contain" },
  title: { fontSize: 26, fontWeight: "bold", marginBottom: 25, color: "#333" },

  input: {
    width: "100%",
    height: 45,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
    backgroundColor: "#FFF",
  },
  inputContrasena: { height: 45, paddingHorizontal: 15 },
  inputWrapper: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    marginBottom: 15,
    backgroundColor: "#FFF",
  },
  eyeButton: { paddingHorizontal: 10 },

  button: {
    marginTop: 10,
    width: "100%",
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});
