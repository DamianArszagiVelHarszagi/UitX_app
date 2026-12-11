import { Button } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

// Plan b: e-mail + wachtwoord zolang UiTID er nie is (Koen antwoordt nie).
export default function Login() {
	const { signIn } = useAuth();
	const [newAccount, setNewAccount] = useState(false);
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	function checkFields() {
		if (newAccount && name.trim() === "") return "Vul je naam in.";
		if (!email.includes("@")) return "Vul een geldig e-mailadres in.";
		if (newAccount && password.length < 8) return "Je wachtwoord moet minstens 8 tekens hebben.";
		if (password === "") return "Vul je wachtwoord in.";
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
			// Stack.Protected in _layout stuurt zelf door naar de app zodra er een token is
			await signIn(data.token);
		} catch (e) {
			// 422 bij registreren = bijna altijd een mail die al bestaat, de rest checkt checkFields al
			if (e.status === 422 && e.errors?.email) setError("Er bestaat al een account met dit e-mailadres.");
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
	text: { fontFamily: fonts.body, fontSize: 16, color: colors.white },
	link: { fontFamily: fonts.bodyBold, color: colors.green },
	error: { fontFamily: fonts.body, fontSize: 14, color: colors.rosered },
});
