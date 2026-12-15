import { Button } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function Login() {
	const { signIn } = useAuth();
	const [newAccount, setNewAccount] = useState(false);
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [agreed, setAgreed] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	function checkFields() {
		if (newAccount && name.trim() === "") return "Vul je naam in.";
		if (!email.includes("@")) return "Vul een geldig e-mailadres in.";
		if (newAccount && password.length < 8) return "Je wachtwoord moet minstens 8 tekens hebben.";
		if (password === "") return "Vul je wachtwoord in.";
		if (newAccount && !agreed) return "Ga akkoord met de voorwaarden om een account te maken.";
		return "";
	}

	async function submit() {
		if (busy) return;
		const fieldError = checkFields();
		setError(fieldError);
		if (fieldError) return;

		setBusy(true);
		try {
			const data = newAccount
				? await api("/register", { method: "POST", body: { name: name.trim(), email: email.trim(), password } })
				: await api("/login", { method: "POST", body: { email: email.trim(), password } });
			await signIn(data.token);
		} catch (e) {
			if (e.status === 422 && e.errors?.email) setError(e.errors.email[0]);
			else setError(e.message);
			setBusy(false);
		}
	}

	async function testLogin() {
		setError("");
		try {
			const data = await api("/login/test", { method: "POST" });
			await signIn(data.token);
		} catch (e) {
			if (e.status === 404) setError("Geen testgebruiker. Seed de database.");
			else setError(e.message);
		}
	}

	function switchMode() {
		setNewAccount(!newAccount);
		setError("");
	}

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === "ios" ? "padding" : "height"}
			style={styles.screen}
		>
			<Text style={styles.title}>{newAccount ? "Account maken" : "Inloggen"}</Text>

			{newAccount && (
				<TextInput
					value={name}
					onChangeText={setName}
					placeholder="Naam"
					placeholderTextColor="#8E8E93"
					autoComplete="name"
					style={styles.input}
				/>
			)}
			<TextInput
				value={email}
				onChangeText={setEmail}
				placeholder="E-mailadres"
				placeholderTextColor="#8E8E93"
				autoCapitalize="none"
				autoComplete="email"
				keyboardType="email-address"
				style={styles.input}
			/>
			<TextInput
				value={password}
				onChangeText={setPassword}
				placeholder="Wachtwoord"
				placeholderTextColor="#8E8E93"
				autoCapitalize="none"
				autoComplete={newAccount ? "new-password" : "current-password"}
				secureTextEntry
				style={styles.input}
			/>

			{newAccount && (
				<View style={styles.agree}>
					<Pressable
						onPress={() => setAgreed(!agreed)}
						hitSlop={8}
						accessibilityRole="checkbox"
						accessibilityState={{ checked: agreed }}
						accessibilityLabel="Ik ga akkoord met de gebruiksvoorwaarden en de privacyverklaring"
					>
						<Ionicons name={agreed ? "checkbox" : "square-outline"} size={28} color={colors.green} />
					</Pressable>
					<Text style={[styles.text, styles.agreeText]}>
						Ik ga akkoord met de{" "}
						<Text style={styles.link} onPress={() => router.push("/voorwaarden")}>gebruiksvoorwaarden</Text>
						{" "}en de{" "}
						<Text style={styles.link} onPress={() => router.push("/voorwaarden")}>privacyverklaring</Text>
					</Text>
				</View>
			)}

			{error !== "" && <Text style={styles.error}>{error}</Text>}

			<Button
				label={busy ? "Even geduld..." : newAccount ? "Account maken" : "Inloggen"}
				onPress={submit}
			/>
			<Pressable onPress={switchMode} accessibilityRole="button" style={styles.switch}>
				<Text style={styles.text}>
					{newAccount ? "Heb je al een account? " : "Nog geen account? "}
					<Text style={styles.link}>{newAccount ? "Inloggen" : "Account maken"}</Text>
				</Text>
			</Pressable>

			{__DEV__ && <Button label="Doorgaan als testgebruiker" variant="secondary" onPress={testLogin} />}
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, justifyContent: "center", padding: 24, gap: 16, backgroundColor: colors.background },
	title: { fontFamily: fonts.title, fontSize: 28, color: colors.green },
	input: {
		height: 46,
		paddingHorizontal: 18,
		borderRadius: 23,
		borderWidth: 1,
		borderColor: colors.green,
		backgroundColor: colors.white,
		fontFamily: fonts.body,
		fontSize: 16,
		color: "#1A1A1A",
	},
	switch: { alignItems: "center", paddingVertical: 8 },
	agree: { flexDirection: "row", alignItems: "center", gap: 10 },
	agreeText: { flex: 1 },
	text: { fontFamily: fonts.body, fontSize: 16, color: colors.white },
	link: { fontFamily: fonts.bodyBold, color: colors.green },
	error: { fontFamily: fonts.body, fontSize: 14, color: colors.rosered },
});
