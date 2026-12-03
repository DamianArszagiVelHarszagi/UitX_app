import { Button } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/lib/api";

export default function LoginName() {
	const router = useRouter();
	const [name, setName] = useState("");
	const [error, setError] = useState("");

	async function saveName() {
		setError("");
		try {
			await api("/me", { method: "PATCH", body: { name: name.trim() } });
			router.replace("/");
		} catch {
			setError("Vul een naam in.");
		}
	}

	return (
		<View style={styles.screen}>
			<Text style={styles.title}>Hoe heet je?</Text>
			<Text style={styles.text}>Dit is de naam die je vrienden zien.</Text>
			<TextInput
				style={styles.input}
				value={name}
				onChangeText={setName}
				placeholder="Naam"
				placeholderTextColor={colors.placeholder}
			/>
			{error !== "" && <Text style={styles.error}>{error}</Text>}
			<Button label="Verder" onPress={saveName} />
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
