import { Button } from "@/components/ui";
import { colors, fonts } from "@/styles/colors";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

// Inloggen gebeurt later met UiTID (golf 5). Tot dan is er alleen tijdens het ontwikkelen een test-login.
export default function Login() {
	const { signIn } = useAuth();
	const [error, setError] = useState("");

	async function testLogin() {
		setError("");
		try {
			const data = await api("/login/test", { method: "POST" });
			// Stack.Protected in _layout stuurt zelf door naar de app zodra er een token is
			await signIn(data.token);
		} catch (e) {
			if (e.status === 404) setError("Geen testgebruiker. Seed de database.");
			else if (e.status) setError("Er ging iets mis op de server.");
			else setError("Geen verbinding met de server.");
		}
	}

	return (
		<View style={styles.screen}>
			<Text style={styles.title}>Inloggen</Text>
			<Text style={styles.text}>Inloggen met UiTID komt binnenkort.</Text>
			{__DEV__ && <Button label="Doorgaan als testgebruiker" onPress={testLogin} />}
			{error !== "" && <Text style={styles.error}>{error}</Text>}
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, justifyContent: "center", padding: 24, gap: 16, backgroundColor: colors.background },
	title: { fontFamily: fonts.title, fontSize: 28, color: colors.green },
	text: { fontFamily: fonts.body, fontSize: 16, color: colors.white },
	error: { fontFamily: fonts.body, fontSize: 14, color: colors.rosered },
});
