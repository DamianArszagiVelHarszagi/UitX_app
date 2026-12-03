import { Button } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const messages = {
	invalid_code: "Deze code klopt niet.",
	code_expired: "Deze code is verlopen. Vraag een nieuwe aan.",
	too_many_attempts: "Te veel pogingen. Vraag een nieuwe code aan.",
};

export default function LoginCode() {
	const router = useRouter();
	const { email } = useLocalSearchParams();
	const { signIn } = useAuth();
	const [code, setCode] = useState("");
	const [error, setError] = useState("");

	async function verify() {
		setError("");
		try {
			const data = await api("/login/verify", { method: "POST", body: { email, code } });
			await signIn(data.token);
			router.replace(data.is_new ? "/login-name" : "/");
		} catch (e) {
			setError(messages[e.code] ?? (e.status === 429 ? messages.too_many_attempts : "Er ging iets mis. Probeer opnieuw."));
		}
	}

	return (
		<View style={styles.screen}>
			<Text style={styles.title}>Code invullen</Text>
			<Text style={styles.text}>We stuurden een code van 6 cijfers naar {email}.</Text>
			<TextInput
				style={styles.input}
				value={code}
				onChangeText={setCode}
				placeholder="123456"
				placeholderTextColor={colors.placeholder}
				keyboardType="number-pad"
				maxLength={6}
			/>
			{error !== "" && <Text style={styles.error}>{error}</Text>}
			<Button label="Inloggen" onPress={verify} />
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
