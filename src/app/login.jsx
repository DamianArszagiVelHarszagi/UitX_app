import { Button } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/lib/api";

export default function Login() {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [error, setError] = useState("");

	async function sendCode() {
		setError("");
		try {
			await api("/login/code", { method: "POST", body: { email: email.trim() } });
			router.push({ pathname: "/login-code", params: { email: email.trim() } });
		} catch (e) {
			setError(e.status === 429 ? "Te veel pogingen. Probeer het later opnieuw." : e.status ? "Vul een geldig e-mailadres in." : "Geen verbinding met de server.");
		}
	}

	return (
		<View style={styles.screen}>
			<Text style={styles.title}>Inloggen</Text>
			<Text style={styles.text}>Vul je e-mailadres in. We sturen je een code.</Text>
			<TextInput
				style={styles.input}
				value={email}
				onChangeText={setEmail}
				placeholder="E-mailadres"
				placeholderTextColor={colors.placeholder}
				keyboardType="email-address"
				autoCapitalize="none"
				autoCorrect={false}
			/>
			{error !== "" && <Text style={styles.error}>{error}</Text>}
			<Button label="Verstuur code" onPress={sendCode} />
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, justifyContent: "center", padding: 24, gap: 16, backgroundColor: colors.background },
	title: { fontFamily: fonts.title, fontSize: 28, color: colors.green },
	text: { fontFamily: fonts.body, fontSize: 16, color: colors.white },
	input: {
		height: 46,
		borderWidth: 2,
		borderColor: colors.green,
		borderRadius: 12,
		paddingHorizontal: 16,
		fontFamily: fonts.body,
		fontSize: 16,
		color: colors.white,
	},
	error: { fontFamily: fonts.body, fontSize: 14, color: colors.rosered },
});
